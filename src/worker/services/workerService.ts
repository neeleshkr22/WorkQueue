import { Redis as RedisClient } from 'ioredis';
import { Task, TaskStatus, Metrics, MetricsSummary } from '../../common/types';
import { getRedisClient, createDuplicateClient } from '../../common/redis';
import { config } from '../../common/config';
import { deserializeTask, serializeTask, decrementRetries, hasRetriesRemaining } from '../../common/utils';
import { taskHandlerRegistry, defaultHandlers } from '../handlers';

// handles processing tasks from the redis queue
export class WorkerService {
  private redis: RedisClient;
  private blockingRedis: RedisClient;
  private isRunning: boolean = false;
  private startTime: Date;
  private jobsDone: number = 0;
  private jobsFailed: number = 0;

  constructor() {
    this.redis = getRedisClient();
    // need separate connection for blocking ops so we can still do other redis calls
    this.blockingRedis = createDuplicateClient();
    this.startTime = new Date();
    this.registerDefaultHandlers();
  }

  private registerDefaultHandlers(): void {
    for (const handler of defaultHandlers) {
      taskHandlerRegistry.register(handler);
    }
  }

  async start(): Promise<void> {
    if (this.isRunning) {
      console.log('[WARN] Worker is already running');
      return;
    }

    this.isRunning = true;
    this.startTime = new Date();
    console.log('[INFO] Worker service started');
    console.log(`[INFO] Registered handlers: ${taskHandlerRegistry.getRegisteredTypes().join(', ')}`);

    // start polling for tasks
    this.pollQueue();
  }

  async stop(): Promise<void> {
    this.isRunning = false;
    console.log('[INFO] Worker service stopping...');
    await this.blockingRedis.disconnect();
  }

  private async pollQueue(): Promise<void> {
    while (this.isRunning) {
      try {
        await this.processNextTask();
      } catch (error) {
        console.error('[ERROR] Error in poll loop:', error);
        // wait a bit before retrying so we don't spam errors
        await this.sleep(1000);
      }
    }
  }

  private async processNextTask(): Promise<void> {
    // BRPOPLPUSH atomically moves task from main queue to processing queue
    // this way if we crash, task is still in processing queue and not lost
    const taskJson = await this.blockingRedis.brpoplpush(
      config.queue.name,
      config.queue.processingName,
      0
    );

    if (!taskJson) {
      return;
    }

    let task: Task;
    try {
      task = deserializeTask(taskJson);
      console.log(`[INFO] Received task: ${task.type} (ID: ${task.id})`);
    } catch (error) {
      console.error('[ERROR] Failed to parse task:', error);
      await this.redis.lrem(config.queue.processingName, 1, taskJson);
      this.jobsFailed++;
      return;
    }

    try {
      await this.processTask(task);
      // task done, remove from processing queue
      await this.redis.lrem(config.queue.processingName, 1, taskJson);
      this.jobsDone++;
      console.log(`[INFO] Task completed: ${task.type} (ID: ${task.id})`);
    } catch (error) {
      console.error(`[ERROR] Task failed: ${task.type} (ID: ${task.id})`, error);
      await this.handleFailedTask(task, taskJson, error);
    }
  }

  private async processTask(task: Task): Promise<void> {
    const handler = taskHandlerRegistry.getHandler(task.type);

    if (!handler) {
      throw new Error(`No handler found for task type: ${task.type}`);
    }

    await handler.execute(task);
  }

  private async handleFailedTask(task: Task, originalJson: string, error: any): Promise<void> {
    // remove from processing queue first
    await this.redis.lrem(config.queue.processingName, 1, originalJson);

    if (hasRetriesRemaining(task)) {
      // still has retries, put back in queue
      const retriedTask = decrementRetries(task);
      const retriedJson = serializeTask(retriedTask);
      console.log(`[INFO] Retrying task: ${task.type} (${retriedTask.retries} retries left)`);
      await this.redis.lpush(config.queue.name, retriedJson);
    } else {
      // no more retries, move to dead letter queue
      console.log(`[INFO] Moving to dead letter: ${task.type} (ID: ${task.id})`);
      const deadLetterTask = {
        ...task,
        status: TaskStatus.DEAD_LETTER,
        error: error instanceof Error ? error.message : String(error),
        failedAt: new Date().toISOString(),
      };
      await this.redis.lpush(config.queue.deadLetterName, JSON.stringify(deadLetterTask));
      this.jobsFailed++;
    }
  }

  async getMetrics(): Promise<Metrics> {
    const [totalJobsInQueue, jobsProcessing, jobsInDeadLetter] = await Promise.all([
      this.redis.llen(config.queue.name),
      this.redis.llen(config.queue.processingName),
      this.redis.llen(config.queue.deadLetterName),
    ]);

    return {
      totalJobsInQueue,
      jobsProcessing,
      jobsDone: this.jobsDone,
      jobsFailed: this.jobsFailed,
      jobsInDeadLetter,
      uptime: Date.now() - this.startTime.getTime(),
      lastUpdated: new Date(),
    };
  }

  async getMetricsSummary(): Promise<MetricsSummary> {
    const metrics = await this.getMetrics();
    return {
      total_jobs_in_queue: metrics.totalJobsInQueue,
      jobs_processing: metrics.jobsProcessing,
      jobs_done: metrics.jobsDone,
      jobs_failed: metrics.jobsFailed,
      jobs_in_dead_letter: metrics.jobsInDeadLetter,
      uptime_ms: metrics.uptime,
      last_updated: metrics.lastUpdated.toISOString(),
    };
  }

  getRegisteredTaskTypes(): string[] {
    return taskHandlerRegistry.getRegisteredTypes();
  }

  private sleep(ms: number): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, ms));
  }
}

export const workerService = new WorkerService();
export default workerService;

import { Redis as RedisClient } from 'ioredis';
import { Task, TaskInput, TaskStatus } from '../../common/types';
import { getRedisClient } from '../../common/redis';
import { config } from '../../common/config';
import { createTask, serializeTask, deserializeTask } from '../../common/utils';

// handles adding tasks to the redis queue
export class QueueService {
  private redis: RedisClient;
  private queueName: string;

  constructor() {
    this.redis = getRedisClient();
    this.queueName = config.queue.name;
  }

  async enqueue(taskInput: TaskInput): Promise<Task> {
    const task = createTask(taskInput);
    const serialized = serializeTask(task);
    
    // LPUSH adds to front, BRPOP takes from back = FIFO queue
    await this.redis.lpush(this.queueName, serialized);
    
    console.log(`[INFO] Task enqueued: ${task.type} (ID: ${task.id})`);
    return task;
  }

  async enqueueBatch(taskInputs: TaskInput[]): Promise<Task[]> {
    const tasks = taskInputs.map(input => createTask(input));
    const serializedTasks = tasks.map(task => serializeTask(task));
    
    if (serializedTasks.length > 0) {
      await this.redis.lpush(this.queueName, ...serializedTasks);
    }
    
    console.log(`[INFO] ${tasks.length} tasks enqueued in batch`);
    return tasks;
  }

  async getQueueLength(): Promise<number> {
    return await this.redis.llen(this.queueName);
  }

  async peekQueue(start: number = 0, end: number = 10): Promise<Task[]> {
    const rawTasks = await this.redis.lrange(this.queueName, start, end);
    return rawTasks.map(raw => deserializeTask(raw));
  }

  async clearQueue(): Promise<number> {
    const length = await this.getQueueLength();
    await this.redis.del(this.queueName);
    console.log(`[INFO] Queue cleared: ${length} tasks removed`);
    return length;
  }

  async getQueueStats(): Promise<{
    queueLength: number;
    processingLength: number;
    deadLetterLength: number;
  }> {
    const [queueLength, processingLength, deadLetterLength] = await Promise.all([
      this.redis.llen(config.queue.name),
      this.redis.llen(config.queue.processingName),
      this.redis.llen(config.queue.deadLetterName),
    ]);

    return {
      queueLength,
      processingLength,
      deadLetterLength,
    };
  }
}

export const queueService = new QueueService();
export default queueService;

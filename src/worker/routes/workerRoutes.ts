import { Router, Request, Response } from 'express';
import { workerService } from '../services';
import { config } from '../../common/config';
import { getRedisClient } from '../../common/redis';

const router = Router();

// get worker metrics
router.get('/metrics', async (req: Request, res: Response) => {
  try {
    const metrics = await workerService.getMetricsSummary();
    
    return res.status(200).json({
      success: true,
      metrics,
    });
  } catch (error) {
    console.error('Error getting metrics:', error);
    return res.status(500).json({
      success: false,
      message: 'Failed to get metrics',
      error: error instanceof Error ? error.message : 'Unknown error',
    });
  }
});

// get registered task types
router.get('/task-types', async (req: Request, res: Response) => {
  try {
    const taskTypes = workerService.getRegisteredTaskTypes();
    
    return res.status(200).json({
      success: true,
      taskTypes,
      count: taskTypes.length,
    });
  } catch (error) {
    console.error('Error getting task types:', error);
    return res.status(500).json({
      success: false,
      message: 'Failed to get task types',
      error: error instanceof Error ? error.message : 'Unknown error',
    });
  }
});

// get tasks in dead letter queue
router.get('/dead-letter', async (req: Request, res: Response) => {
  try {
    const redis = getRedisClient();
    const start = parseInt(req.query.start as string) || 0;
    const count = Math.min(parseInt(req.query.count as string) || 10, 100);
    
    const tasks = await redis.lrange(config.queue.deadLetterName, start, start + count - 1);
    const parsedTasks = tasks.map((t: string) => {
      try {
        return JSON.parse(t);
      } catch {
        return { raw: t };
      }
    });
    
    return res.status(200).json({
      success: true,
      count: parsedTasks.length,
      tasks: parsedTasks,
    });
  } catch (error) {
    console.error('Error getting dead letter queue:', error);
    return res.status(500).json({
      success: false,
      message: 'Failed to get dead letter queue',
      error: error instanceof Error ? error.message : 'Unknown error',
    });
  }
});

// clear dead letter queue
router.delete('/dead-letter', async (req: Request, res: Response) => {
  try {
    const confirm = req.query.confirm === 'true';
    
    if (!confirm) {
      return res.status(400).json({
        success: false,
        message: 'Add ?confirm=true to confirm deletion',
      });
    }

    const redis = getRedisClient();
    const count = await redis.llen(config.queue.deadLetterName);
    await redis.del(config.queue.deadLetterName);
    
    return res.status(200).json({
      success: true,
      message: `Dead letter queue cleared: ${count} tasks removed`,
    });
  } catch (error) {
    console.error('Error clearing dead letter queue:', error);
    return res.status(500).json({
      success: false,
      message: 'Failed to clear dead letter queue',
      error: error instanceof Error ? error.message : 'Unknown error',
    });
  }
});

// retry all tasks in dead letter queue
router.post('/dead-letter/retry', async (req: Request, res: Response) => {
  try {
    const redis = getRedisClient();
    const tasks = await redis.lrange(config.queue.deadLetterName, 0, -1);
    
    if (tasks.length === 0) {
      return res.status(200).json({
        success: true,
        message: 'No tasks in dead letter queue',
        retriedCount: 0,
      });
    }

    // Move tasks back to main queue with reset retries
    for (const taskJson of tasks) {
      try {
        const task = JSON.parse(taskJson);
        task.retries = task.retries || 3; // Reset retries
        delete task.error;
        delete task.failedAt;
        await redis.lpush(config.queue.name, JSON.stringify(task));
      } catch {
        // Skip malformed tasks
        continue;
      }
    }

    // Clear dead letter queue
    await redis.del(config.queue.deadLetterName);
    
    return res.status(200).json({
      success: true,
      message: `Retried ${tasks.length} tasks from dead letter queue`,
      retriedCount: tasks.length,
    });
  } catch (error) {
    console.error('Error retrying dead letter tasks:', error);
    return res.status(500).json({
      success: false,
      message: 'Failed to retry dead letter tasks',
      error: error instanceof Error ? error.message : 'Unknown error',
    });
  }
});

// health check
router.get('/health', async (req: Request, res: Response) => {
  try {
    const metrics = await workerService.getMetrics();
    
    return res.status(200).json({
      success: true,
      status: 'healthy',
      service: 'worker',
      metrics: {
        queueLength: metrics.totalJobsInQueue,
        jobsProcessing: metrics.jobsProcessing,
        jobsDone: metrics.jobsDone,
        jobsFailed: metrics.jobsFailed,
        uptimeMs: metrics.uptime,
      },
      timestamp: new Date().toISOString(),
    });
  } catch (error) {
    return res.status(503).json({
      success: false,
      status: 'unhealthy',
      service: 'worker',
      error: error instanceof Error ? error.message : 'Unknown error',
      timestamp: new Date().toISOString(),
    });
  }
});

export default router;

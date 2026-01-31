import { Router, Request, Response } from 'express';
import { queueService } from '../services';
import { validateTaskInput } from '../../common/utils';
import { TaskInput } from '../../common/types';

const router = Router();

// add single task to queue
router.post('/enqueue', async (req: Request, res: Response) => {
  try {
    const taskInput: TaskInput = req.body;
    
    // Validate input
    const validation = validateTaskInput(taskInput);
    if (!validation.valid) {
      return res.status(400).json({
        success: false,
        message: 'Invalid task input',
        errors: validation.errors,
      });
    }

    // Enqueue the task
    const task = await queueService.enqueue(taskInput);
    
    return res.status(200).json({
      success: true,
      message: `Task enqueued successfully: ${task.type}`,
      task: {
        id: task.id,
        type: task.type,
        createdAt: task.createdAt,
      },
    });
  } catch (error) {
    console.error('Error enqueueing task:', error);
    return res.status(500).json({
      success: false,
      message: 'Failed to enqueue task',
      error: error instanceof Error ? error.message : 'Unknown error',
    });
  }
});

// add multiple tasks at once
router.post('/enqueue/batch', async (req: Request, res: Response) => {
  try {
    const taskInputs: TaskInput[] = req.body.tasks;
    
    if (!Array.isArray(taskInputs) || taskInputs.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'Tasks array is required and must not be empty',
      });
    }

    // Validate all inputs
    for (let i = 0; i < taskInputs.length; i++) {
      const validation = validateTaskInput(taskInputs[i]);
      if (!validation.valid) {
        return res.status(400).json({
          success: false,
          message: `Invalid task at index ${i}`,
          errors: validation.errors,
        });
      }
    }

    // Enqueue all tasks
    const tasks = await queueService.enqueueBatch(taskInputs);
    
    return res.status(200).json({
      success: true,
      message: `${tasks.length} tasks enqueued successfully`,
      tasks: tasks.map(t => ({
        id: t.id,
        type: t.type,
        createdAt: t.createdAt,
      })),
    });
  } catch (error) {
    console.error('Error enqueueing batch tasks:', error);
    return res.status(500).json({
      success: false,
      message: 'Failed to enqueue batch tasks',
      error: error instanceof Error ? error.message : 'Unknown error',
    });
  }
});

// get queue stats
router.get('/queue/stats', async (req: Request, res: Response) => {
  try {
    const stats = await queueService.getQueueStats();
    
    return res.status(200).json({
      success: true,
      stats,
    });
  } catch (error) {
    console.error('Error getting queue stats:', error);
    return res.status(500).json({
      success: false,
      message: 'Failed to get queue stats',
      error: error instanceof Error ? error.message : 'Unknown error',
    });
  }
});

// peek at tasks without removing them
router.get('/queue/peek', async (req: Request, res: Response) => {
  try {
    const start = parseInt(req.query.start as string) || 0;
    const count = Math.min(parseInt(req.query.count as string) || 10, 100);
    
    const tasks = await queueService.peekQueue(start, start + count - 1);
    
    return res.status(200).json({
      success: true,
      count: tasks.length,
      tasks,
    });
  } catch (error) {
    console.error('Error peeking queue:', error);
    return res.status(500).json({
      success: false,
      message: 'Failed to peek queue',
      error: error instanceof Error ? error.message : 'Unknown error',
    });
  }
});

// clear entire queue
router.delete('/queue', async (req: Request, res: Response) => {
  try {
    const confirm = req.query.confirm === 'true';
    
    if (!confirm) {
      return res.status(400).json({
        success: false,
        message: 'Add ?confirm=true to confirm queue deletion',
      });
    }

    const removedCount = await queueService.clearQueue();
    
    return res.status(200).json({
      success: true,
      message: `Queue cleared: ${removedCount} tasks removed`,
    });
  } catch (error) {
    console.error('Error clearing queue:', error);
    return res.status(500).json({
      success: false,
      message: 'Failed to clear queue',
      error: error instanceof Error ? error.message : 'Unknown error',
    });
  }
});

// health check
router.get('/health', async (req: Request, res: Response) => {
  try {
    const queueLength = await queueService.getQueueLength();
    
    return res.status(200).json({
      success: true,
      status: 'healthy',
      service: 'producer',
      queueLength,
      timestamp: new Date().toISOString(),
    });
  } catch (error) {
    return res.status(503).json({
      success: false,
      status: 'unhealthy',
      service: 'producer',
      error: error instanceof Error ? error.message : 'Unknown error',
      timestamp: new Date().toISOString(),
    });
  }
});

export default router;

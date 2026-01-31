import express, { Express, Request, Response, NextFunction } from 'express';
import { config } from '../common/config';
import { redisConnection } from '../common/redis';
import { workerRoutes } from './routes';
import { workerService } from './services';

const app: Express = express();

// middleware setup
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// log incoming requests
app.use((req: Request, res: Response, next: NextFunction) => {
  console.log(`[REQUEST] ${req.method} ${req.path}`);
  next();
});

app.use('/', workerRoutes);

// root endpoint - shows available routes
app.get('/', (req: Request, res: Response) => {
  res.json({
    service: 'WorkQueue Worker',
    version: '1.0.0',
    endpoints: {
      metrics: 'GET /metrics',
      taskTypes: 'GET /task-types',
      deadLetter: 'GET /dead-letter',
      clearDeadLetter: 'DELETE /dead-letter?confirm=true',
      retryDeadLetter: 'POST /dead-letter/retry',
      health: 'GET /health',
    },
  });
});

// error handler
app.use((err: Error, req: Request, res: Response, next: NextFunction) => {
  console.error('[ERROR]', err);
  res.status(500).json({
    success: false,
    message: 'Internal server error',
  });
});

// 404 handler
app.use((req: Request, res: Response) => {
  res.status(404).json({
    success: false,
    message: `Route not found: ${req.method} ${req.path}`,
  });
});

// start the server
const startServer = async () => {
  try {
    const redis = redisConnection.getClient();
    await redis.ping();
    console.log('[INFO] Redis connection verified');

    // start the worker to begin processing tasks
    await workerService.start();

    app.listen(config.worker.port, () => {
      console.log(`[INFO] Worker service running on port ${config.worker.port}`);
      console.log(`[INFO] Redis: ${config.redis.host}:${config.redis.port}`);
      console.log(`[INFO] Queue: ${config.queue.name}`);
      console.log(`[INFO] Processing Queue: ${config.queue.processingName}`);
      console.log(`[INFO] Dead Letter Queue: ${config.queue.deadLetterName}`);
    });
  } catch (error) {
    console.error('[ERROR] Failed to start worker:', error);
    process.exit(1);
  }
};

// handle shutdown gracefully
const shutdown = async () => {
  console.log('[INFO] Shutting down worker...');
  await workerService.stop();
  await redisConnection.close();
  process.exit(0);
};

process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);

startServer();

export default app;

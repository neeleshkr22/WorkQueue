import express, { Express, Request, Response, NextFunction } from 'express';
import { config } from '../common/config';
import { redisConnection } from '../common/redis';
import { producerRoutes } from './routes';

const app: Express = express();

// middleware setup
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// log incoming requests
app.use((req: Request, res: Response, next: NextFunction) => {
  console.log(`[REQUEST] ${req.method} ${req.path}`);
  next();
});

app.use('/', producerRoutes);

// root endpoint - shows available routes
app.get('/', (req: Request, res: Response) => {
  res.json({
    service: 'WorkQueue Producer',
    version: '1.0.0',
    endpoints: {
      enqueue: 'POST /enqueue',
      enqueueBatch: 'POST /enqueue/batch',
      queueStats: 'GET /queue/stats',
      peekQueue: 'GET /queue/peek',
      clearQueue: 'DELETE /queue?confirm=true',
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

    app.listen(config.producer.port, () => {
      console.log(`[INFO] Producer service running on port ${config.producer.port}`);
      console.log(`[INFO] Redis: ${config.redis.host}:${config.redis.port}`);
      console.log(`[INFO] Queue: ${config.queue.name}`);
    });
  } catch (error) {
    console.error('[ERROR] Failed to start producer:', error);
    process.exit(1);
  }
};

// handle shutdown gracefully
const shutdown = async () => {
  console.log('[INFO] Shutting down producer...');
  await redisConnection.close();
  process.exit(0);
};

process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);

startServer();

export default app;

import Redis, { Redis as RedisClient } from 'ioredis';
import { config } from '../config';

// manages redis connections using singleton pattern
class RedisConnection {
  private static instance: RedisConnection;
  private client: RedisClient | null = null;

  private constructor() {}

  public static getInstance(): RedisConnection {
    if (!RedisConnection.instance) {
      RedisConnection.instance = new RedisConnection();
    }
    return RedisConnection.instance;
  }

  public getClient(): RedisClient {
    if (!this.client) {
      this.client = new Redis({
        host: config.redis.host,
        port: config.redis.port,
        password: config.redis.password,
        db: config.redis.db,
        maxRetriesPerRequest: 3,
        lazyConnect: true,
        retryStrategy: (times) => Math.min(times * 100, 3000),
      });

      this.client.on('connect', () => {
        console.log('[INFO] Connected to Redis');
      });

      this.client.on('error', (err) => {
        console.error('[ERROR] Redis connection error:', err.message);
      });

      this.client.on('close', () => {
        console.log('[INFO] Redis connection closed');
      });
    }
    return this.client;
  }

  // creates a new connection for blocking operations like BRPOPLPUSH
  public createDuplicateClient(): RedisClient {
    return new Redis({
      host: config.redis.host,
      port: config.redis.port,
      password: config.redis.password,
      db: config.redis.db,
      maxRetriesPerRequest: 3,
      retryStrategy: (times) => Math.min(times * 100, 3000),
    });
  }

  public async close(): Promise<void> {
    if (this.client) {
      await this.client.quit();
      this.client = null;
      console.log('[INFO] Redis connection closed');
    }
  }

  public isConnected(): boolean {
    return this.client?.status === 'ready';
  }
}

export { RedisConnection };
export const redisConnection = RedisConnection.getInstance();
export const getRedisClient = () => redisConnection.getClient();
export const createDuplicateClient = () => redisConnection.createDuplicateClient();
export default redisConnection;

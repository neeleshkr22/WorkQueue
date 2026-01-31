// redis exports
import { RedisConnection } from './connection';

export const redisConnection = RedisConnection.getInstance();
export const getRedisClient = () => redisConnection.getClient();
export const createDuplicateClient = () => redisConnection.createDuplicateClient();

export { RedisConnection } from './connection';

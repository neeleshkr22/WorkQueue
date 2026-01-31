import dotenv from 'dotenv';
import path from 'path';

// load env variables from .env file
dotenv.config({ path: path.resolve(__dirname, '../../../.env') });

// app config
export const config = {
  redis: {
    host: process.env.REDIS_HOST || 'localhost',
    port: parseInt(process.env.REDIS_PORT || '6379', 10),
    password: process.env.REDIS_PASSWORD || undefined,
    db: parseInt(process.env.REDIS_DB || '0', 10),
  },
  
  producer: {
    port: parseInt(process.env.PRODUCER_PORT || '8080', 10),
  },
  
  worker: {
    port: parseInt(process.env.WORKER_PORT || '8081', 10),
    pollInterval: parseInt(process.env.WORKER_POLL_INTERVAL || '5000', 10),
  },
  
  queue: {
    name: process.env.QUEUE_NAME || 'work_queue',
    processingName: process.env.PROCESSING_QUEUE_NAME || 'work_queue:processing',
    deadLetterName: process.env.DEAD_LETTER_QUEUE_NAME || 'work_queue:dead_letter',
  },
};

export default config;

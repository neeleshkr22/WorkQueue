// task object that goes into the queue
export interface Task {
  id?: string;
  type: string; // like 'send_email', 'resize_image', etc.
  payload: Record<string, any>;
  retries: number;
  createdAt?: Date;
  status?: TaskStatus;
}

// task status values
export enum TaskStatus {
  PENDING = 'pending',
  PROCESSING = 'processing',
  COMPLETED = 'completed',
  FAILED = 'failed',
  DEAD_LETTER = 'dead_letter'
}

// what you send when creating a task
export interface TaskInput {
  type: string;
  payload: Record<string, any>;
  retries?: number;
}

// how task is stored in redis
export interface SerializedTask {
  id: string;
  type: string;
  payload: string;
  retries: number;
  createdAt: string;
  status: TaskStatus;
}

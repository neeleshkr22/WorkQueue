import { v4 as uuidv4 } from 'uuid';
import { Task, TaskInput, TaskStatus, SerializedTask } from '../types';

// creates a new task with a unique id
export function createTask(input: TaskInput): Task {
  return {
    id: uuidv4(),
    type: input.type,
    payload: input.payload,
    retries: input.retries ?? 3,
    createdAt: new Date(),
    status: TaskStatus.PENDING,
  };
}

// convert task object to json string for redis
export function serializeTask(task: Task): string {
  const serialized: SerializedTask = {
    id: task.id!,
    type: task.type,
    payload: JSON.stringify(task.payload),
    retries: task.retries,
    createdAt: task.createdAt?.toISOString() || new Date().toISOString(),
    status: task.status || TaskStatus.PENDING,
  };
  return JSON.stringify(serialized);
}

// convert json string back to task object
export function deserializeTask(data: string): Task {
  const serialized: SerializedTask = JSON.parse(data);
  return {
    id: serialized.id,
    type: serialized.type,
    payload: JSON.parse(serialized.payload),
    retries: serialized.retries,
    createdAt: new Date(serialized.createdAt),
    status: serialized.status,
  };
}

// check if task input has required fields
export function validateTaskInput(input: any): { valid: boolean; errors: string[] } {
  const errors: string[] = [];

  if (!input) {
    errors.push('Task input is required');
    return { valid: false, errors };
  }

  if (!input.type || typeof input.type !== 'string') {
    errors.push('Task type is required and must be a string');
  }

  if (!input.payload || typeof input.payload !== 'object') {
    errors.push('Task payload is required and must be an object');
  }

  if (input.retries !== undefined && (typeof input.retries !== 'number' || input.retries < 0)) {
    errors.push('Task retries must be a non-negative number');
  }

  return {
    valid: errors.length === 0,
    errors,
  };
}

// check if task can be retried
export function hasRetriesRemaining(task: Task): boolean {
  return task.retries > 0;
}

// decrease retry count by 1
export function decrementRetries(task: Task): Task {
  return {
    ...task,
    retries: Math.max(0, task.retries - 1),
  };
}

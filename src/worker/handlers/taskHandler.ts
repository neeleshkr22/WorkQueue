import { Task } from '../../common/types';

// interface that all task handlers must implement
export interface TaskHandler {
  type: string;
  execute(task: Task): Promise<void>;
}

// keeps track of all registered handlers
export class TaskHandlerRegistry {
  private handlers: Map<string, TaskHandler> = new Map();

  register(handler: TaskHandler): void {
    this.handlers.set(handler.type, handler);
    console.log(`[INFO] Registered handler: ${handler.type}`);
  }

  getHandler(type: string): TaskHandler | undefined {
    return this.handlers.get(type);
  }

  hasHandler(type: string): boolean {
    return this.handlers.has(type);
  }

  getRegisteredTypes(): string[] {
    return Array.from(this.handlers.keys());
  }

  unregister(type: string): boolean {
    return this.handlers.delete(type);
  }
}

export const taskHandlerRegistry = new TaskHandlerRegistry();
export default taskHandlerRegistry;

export interface HeldRoutineLock {
  addTaskAndRelease(taskId: string): Promise<void>;
}

export interface HeldRoutineLock {
  countWaiters(): Promise<number>;
  addTaskAndRelease(taskId: string): Promise<void>;
}

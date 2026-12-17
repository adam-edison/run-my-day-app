export interface HeldTask {
  id: string;
  userId: string;
  title: string;
  operationId: string;
}

export interface HeldTaskLock {
  countWaiters(): Promise<number>;
  release(): Promise<void>;
}

export interface BlockedSessionCount extends Record<string, unknown> {
  count: number;
}

export interface BackendProcess extends Record<string, unknown> {
  pid: number;
}

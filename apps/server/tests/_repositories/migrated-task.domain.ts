export interface MigratedTask {
  userId: string;
  title: string;
}

export interface MigratedStep extends Record<string, unknown> {
  userId: string;
  position: number;
  title: string;
  estimateSeconds: number;
}

export interface MigratedStatus extends Record<string, unknown> {
  item: 'task' | 'step';
  status: string;
}

export interface MigratedRepeatTask extends MigratedTask {
  repeat: Record<string, unknown>;
}

export interface MigratedRepeatEvent {
  userId: string;
  taskId: string;
  repeat: Record<string, unknown>;
}

export interface MigratedRepeats extends Record<string, unknown> {
  taskRepeat: unknown;
  eventRepeat: unknown;
}

export interface MigratedPriority extends Record<string, unknown> {
  priority: string;
}

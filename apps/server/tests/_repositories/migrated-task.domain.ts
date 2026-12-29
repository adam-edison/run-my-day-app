export interface MigratedTask {
  userId: string;
  title: string;
}

export interface MigratedTaskStep extends MigratedTask {
  taskId: string;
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

export interface MigratedTaskWithStatus extends MigratedTask {
  status: string;
  statusBeforeDone: string | null;
}

export interface MigratedTaskStatuses extends Record<string, unknown> {
  title: string;
  status: string;
  statusBeforeDone: string | null;
}

export interface MigratedCompletion {
  userId: string;
  completion: object;
}

export interface MigratedRepeatingTask extends MigratedTask {
  repeat: object;
}

export interface MigratedRepeatEdit extends MigratedTaskStep {
  old: object;
  new: object;
}

export interface MigratedRepeatChange extends Record<string, unknown> {
  repeat: { old: object; new: object };
}

export interface MigratedEvent {
  userId: string;
  itemType: 'task' | 'step';
  itemId: string;
  eventType: string;
  changes: object;
}

export interface MigratedStatusEvent {
  userId: string;
  taskId: string;
  status: string;
  occurredAt: string;
}

export interface MigratedEventChanges extends Record<string, unknown> {
  eventType: string;
  changes: object;
}

export interface MigratedTaskView {
  userId: string;
  name: string;
  filter: object;
}

export interface MigratedTaskViewFilter extends Record<string, unknown> {
  filter: object;
}

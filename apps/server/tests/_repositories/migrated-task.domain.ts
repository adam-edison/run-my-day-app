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

export interface MigratedPriority extends Record<string, unknown> {
  priority: string;
}

export interface MigratedStepInsert {
  userId: string;
  taskId: string;
  title: string;
}

export interface MigratedActivityEventInsert {
  userId: string;
  itemId: string;
  eventType: 'edited' | 'deleted';
  changes: unknown;
}

export interface MigratedLoopCount extends Record<string, unknown> {
  loopCount: number;
}

export interface MigratedActivityChanges extends Record<string, unknown> {
  changes: unknown;
}

export interface MigratedGroupId extends Record<string, unknown> {
  groupId: string | null;
}

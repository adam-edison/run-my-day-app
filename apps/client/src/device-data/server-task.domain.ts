import type { CopyReplacement, StoredOutboxEntry } from '@run-my-day/core/sync';
import type { Task } from '@run-my-day/core/task';

export interface ServerTask {
  task: Task;
  sentEntryId: string;
  entries: StoredOutboxEntry[];
}

export type TaskReplacementResult = CopyReplacement | 'unchanged';

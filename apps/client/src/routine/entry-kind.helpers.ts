import type { EntryContent } from '@run-my-day/core/routine-editor';

import type { EntryKind } from './routine.domain';

export function toEntryKind(entry: EntryContent): EntryKind {
  if ('task' in entry) {
    return 'task';
  }

  return 'view' in entry ? 'view' : 'routine';
}

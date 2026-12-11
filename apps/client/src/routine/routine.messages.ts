import { type RoutineEntry, toRoutineEstimateSeconds } from '@run-my-day/core/routine';
import { formatEstimate } from '@run-my-day/core/task';

import type { AddFormTexts } from '../form/form.domain';

export function toEntrySummaryText(entries: Pick<RoutineEntry, 'task'>[]): string {
  const taskCount = entries.length === 1 ? '1 task' : `${entries.length} tasks`;
  const estimateSeconds = toRoutineEstimateSeconds(entries);
  const estimate = formatEstimate(estimateSeconds);
  return `${taskCount} · ${estimate}`;
}

export const ADD_ROUTINE_TEXTS: AddFormTexts = {
  formLabel: 'Add a routine',
  fieldLabel: 'Routine name',
  placeholder: 'Add a routine, press Enter',
  addingMessage: 'Adding routine…',
  unconfirmedMessage:
    'The server did not confirm the routine. ' + 'Refresh to check whether it was added.',
  refreshTitle: 'Refresh routines',
};

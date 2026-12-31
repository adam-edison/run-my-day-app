import { MAX_DAYS_AHEAD, MIN_DAYS_AHEAD } from '@run-my-day/core/calendar';
import type { ReadAheadProblem } from '@run-my-day/core/calendar-screen';

import { NumberDialog } from '../../form/components/NumberDialog.component';
import type { ReadAheadDialogProps } from '../calendar.domain';

const problemMessages: Record<ReadAheadProblem, string> = {
  outOfRange: `Use a number from ${MIN_DAYS_AHEAD} to ${MAX_DAYS_AHEAD}.`,
  saveFailed: 'The number of days was not saved. Try again.',
};

export function ReadAheadDialog({ draft, ...dialogProps }: ReadAheadDialogProps) {
  const { text, problem } = draft;

  return (
    <NumberDialog
      {...dialogProps}
      title="Read ahead"
      fieldLabel="Number of days"
      unit="days"
      text={text}
      errorMessage={problem === null ? null : problemMessages[problem]}
    />
  );
}

import {
  appendDurationDigit,
  formatDurationDigits,
  toDurationSeconds,
} from '@run-my-day/core/task-editor';
import { stepEstimateSecondsSchema } from '@run-my-day/core/task';

import type { DigitEntry } from '../step-dialog.domain';
import { useDigitEntry } from './use-digit-entry.hook';

const durationRules = {
  appendDigit: appendDurationDigit,
  toDisplay: formatDurationDigits,
  toValue: toDurationSeconds,
  schema: stepEstimateSecondsSchema,
};

export function useDurationEntry(
  keptDigits: string | null,
  onChoose: (estimateSeconds: number) => void
): DigitEntry {
  return useDigitEntry(durationRules, keptDigits, onChoose);
}

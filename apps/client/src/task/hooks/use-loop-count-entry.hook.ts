import { appendLoopCountDigit, toLoopCount } from '@run-my-day/core/task-editor';
import { stepLoopCountSchema } from '@run-my-day/core/task';

import type { DigitEntry } from '../step-dialog.domain';
import { useDigitEntry } from './use-digit-entry.hook';

const loopCountRules = {
  appendDigit: appendLoopCountDigit,
  toDisplay: (digits: string) => digits,
  toValue: toLoopCount,
  schema: stepLoopCountSchema,
};

export function useLoopCountEntry(
  keptDigits: string | null,
  onChoose: (loopCount: number) => void
): DigitEntry {
  return useDigitEntry(loopCountRules, keptDigits, onChoose);
}

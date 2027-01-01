import {
  changeStepPartCount,
  type StepPart,
  toStepPartCount,
  toStepParts,
} from '@run-my-day/core/task-editor';
import { useState } from 'react';

import type { ShownStepParts, StepSplitFormProps } from '../step-split.domain';

export function useStepParts({ step, limit, onSplit }: StepSplitFormProps) {
  const [{ parts, error }, setShown] = useState<ShownStepParts>(() => {
    const count = toStepPartCount(step.estimateSeconds, limit);
    return { parts: toStepParts(step, count), error: null };
  });

  return {
    parts,
    error,
    changeCount(count: number): void {
      const changed = changeStepPartCount(step, parts, count);
      setShown({ parts: changed, error: null });
    },
    changePart(index: number, change: Partial<StepPart>): void {
      const changed = parts.map((part, place) => (place === index ? { ...part, ...change } : part));
      setShown({ parts: changed, error: null });
    },
    split(): void {
      const [splitError = null] = onSplit(parts);
      setShown({ parts, error: splitError });
    },
  };
}

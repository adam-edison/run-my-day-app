import {
  changeStepPartCount,
  type StepPart,
  toStepPartCount,
  toStepParts,
} from '@run-my-day/core/task-editor';
import { useState } from 'react';

import type { ShownStepParts, StepSplitFormProps } from '../step-split.domain';

export function useStepParts({ step, limit, onSplit }: StepSplitFormProps) {
  const [{ parts, errors }, setShown] = useState<ShownStepParts>(() => {
    const count = toStepPartCount(step.estimateSeconds, limit);
    return { parts: toStepParts(step, count), errors: [] };
  });

  return {
    parts,
    splitError: errors.find(({ partIndex }) => partIndex === null)?.message ?? null,
    nameErrors: parts.map(
      (_part, index) => errors.find(({ partIndex }) => partIndex === index)?.message ?? null
    ),
    changeCount(count: number): void {
      const changed = changeStepPartCount(step, parts, count);
      setShown({ parts: changed, errors: [] });
    },
    changePart(index: number, change: Partial<StepPart>): void {
      const changed = parts.map((part, place) => (place === index ? { ...part, ...change } : part));
      setShown({ parts: changed, errors: [] });
    },
    split(): void {
      const splitErrors = onSplit(parts);
      setShown({ parts, errors: splitErrors });
    },
  };
}

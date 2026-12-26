import { defaultStepEstimateSeconds, defaultStepLoopCount } from '@run-my-day/core/task';
import { useState } from 'react';

import { useKeepOnExpiry, useKeptInput } from '../../authentication/hooks/use-kept-input.hook';
import type { NewStepDraft } from '../step-adder.domain';

const NEW_STEP_KEY = 'new-step-draft';

const emptyStepDraft: NewStepDraft = {
  title: '',
  estimateSeconds: defaultStepEstimateSeconds,
  loopCount: defaultStepLoopCount,
};

export function useNewStepDraft() {
  const kept = useKeptInput<NewStepDraft>(NEW_STEP_KEY);
  const [draft, setDraft] = useState(kept ?? emptyStepDraft);
  useKeepOnExpiry(NEW_STEP_KEY, draft === emptyStepDraft ? null : draft);

  return {
    draft,
    change: (changes: Partial<NewStepDraft>) => setDraft(current => ({ ...current, ...changes })),
    discard: () => setDraft(emptyStepDraft),
  };
}

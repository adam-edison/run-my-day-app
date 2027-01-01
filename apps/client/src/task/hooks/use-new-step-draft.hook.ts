import type { AfterAdd } from '@run-my-day/core/name-capture';
import { defaultStepEstimateSeconds, defaultStepLoopCount } from '@run-my-day/core/task';
import { useState } from 'react';

import { useKeepOnExpiry, useKeptInput } from '../../authentication/hooks/use-kept-input.hook';
import type { NewStepDraft, NewStepInput, StepKind } from '../step-adder.domain';

const NEW_STEP_KEY = 'new-step-draft';

const emptyStepDraft: NewStepDraft = {
  title: '',
  estimateSeconds: defaultStepEstimateSeconds,
  loopCount: defaultStepLoopCount,
};

export function useNewStepDraft({ isOpen, added, stepAdder, onAdded, onClose }: NewStepInput) {
  const kept = useKeptInput<NewStepDraft>(NEW_STEP_KEY);
  const [draft, setDraft] = useState(kept ?? emptyStepDraft);
  const [addError, setAddError] = useState<string | null>(null);
  useKeepOnExpiry(NEW_STEP_KEY, draft === emptyStepDraft ? null : draft);

  if (!isOpen && addError !== null) {
    setAddError(null);
  }

  return {
    draft,
    addError: addError ?? stepAdder?.saveError ?? null,
    change(changes: Partial<NewStepDraft>): void {
      setAddError(null);
      setDraft(current => ({ ...current, ...changes }));
    },
    discard(): void {
      setAddError(null);
      setDraft(emptyStepDraft);
    },
    add(kind: StepKind, afterAdd: AfterAdd): void {
      const error = stepAdder?.onAdd({ kind, ...draft }, afterAdd) ?? null;
      setAddError(error);

      if (error !== null) {
        added.hide();
        return;
      }

      const addedTitle = draft.title.trim();
      setDraft(emptyStepDraft);
      onAdded();

      if (afterAdd === 'stay') {
        added.show(addedTitle);
      } else {
        onClose();
      }
    },
  };
}

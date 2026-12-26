import { useState } from 'react';

import type { AddKind, StepAdder } from '../step-adder.domain';

export function useAddKind(stepAdder: StepAdder | null, isOpen: boolean) {
  const [chosenKind, setChosenKind] = useState<AddKind | null>(null);
  const kinds = toAddKinds(stepAdder);
  const kind = kinds.find(candidate => candidate === chosenKind) ?? kinds[0] ?? 'task';

  if (!isOpen && chosenKind !== null) {
    setChosenKind(null);
  }

  return { kinds, kind, chooseKind: setChosenKind };
}

function toAddKinds(stepAdder: StepAdder | null): AddKind[] {
  if (stepAdder === null) {
    return ['task'];
  }

  if (stepAdder.place === null) {
    return ['step', 'group', 'task'];
  }

  return stepAdder.place.groupKey === null ? ['step', 'group'] : ['step'];
}

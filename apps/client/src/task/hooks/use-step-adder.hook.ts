import type { AfterAdd } from '@run-my-day/core/name-capture';
import type { StepPlace } from '@run-my-day/core/task-editor';
import { useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';

import { CaptureContext } from '../../navigation/capture.context';
import { useShareStepAdder } from '../../navigation/hooks/use-share-step-adder.hook';
import type { NewStep, StepAdder, StepAdderInput } from '../step-adder.domain';

export function useStepAdder({ isActive, isGroupAllowedAt, onAdd }: StepAdderInput) {
  const openAdd = useContext(CaptureContext);
  const [place, setPlace] = useState<StepPlace | null>(null);
  const canAddGroup = place === null || isGroupAllowedAt(place);
  const latestOnAdd = useRef(onAdd);

  useEffect(() => {
    latestOnAdd.current = onAdd;
  }, [onAdd]);

  const adder = useMemo(
    (): StepAdder => ({
      place,
      canAddGroup,
      onAdd: (step: NewStep, afterAdd: AfterAdd) => {
        latestOnAdd.current(step, place, afterAdd);
        setPlace(place === null ? null : { ...place, index: place.index + 1 });
      },
      onClose: () => setPlace(null),
    }),
    [place, canAddGroup]
  );
  useShareStepAdder(isActive ? adder : null);

  return useCallback(
    (chosenPlace: StepPlace) => {
      setPlace(chosenPlace);
      openAdd(null);
    },
    [openAdd]
  );
}

import type { AfterAdd } from '@run-my-day/core/name-capture';
import type { StepPlace } from '@run-my-day/core/task-editor';
import { useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';

import { CaptureContext } from '../../navigation/capture.context';
import { useShareStepAdder } from '../../navigation/hooks/use-share-step-adder.hook';
import type { NewStep, StepAdder, StepAdderInput } from '../step-adder.domain';

export function useStepAdder({
  isActive,
  saveError,
  isGroupAllowedAt,
  toPlaceBelow,
  onAdd,
}: StepAdderInput) {
  const openAdd = useContext(CaptureContext);
  const [place, setPlace] = useState<StepPlace | null>(null);
  const [addedKey, setAddedKey] = useState<string | null>(null);
  const canAddGroup = place === null || isGroupAllowedAt(place);
  const latest = useRef({ toPlaceBelow, onAdd });

  useEffect(() => {
    latest.current = { toPlaceBelow, onAdd };
  }, [toPlaceBelow, onAdd]);

  const adder = useMemo(
    (): StepAdder => ({
      place,
      canAddGroup,
      saveError,
      onAdd: (step: NewStep, afterAdd: AfterAdd) => {
        const nextPlace = addedKey === null ? place : latest.current.toPlaceBelow(addedKey);
        const result = latest.current.onAdd(step, nextPlace, afterAdd);

        if (result.type === 'refused') {
          return result.message;
        }

        setAddedKey(place === null ? null : result.key);
        return null;
      },
      onClose: () => {
        setPlace(null);
        setAddedKey(null);
      },
    }),
    [place, addedKey, canAddGroup, saveError]
  );
  useShareStepAdder(isActive ? adder : null);

  return useCallback(
    (chosenPlace: StepPlace) => {
      setPlace(chosenPlace);
      setAddedKey(null);
      openAdd(null);
    },
    [openAdd]
  );
}

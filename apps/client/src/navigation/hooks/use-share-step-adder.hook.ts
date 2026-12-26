import { useFocusEffect } from 'expo-router';
import { useCallback, useContext } from 'react';

import type { StepAdder } from '../../task/step-adder.domain';
import { StepAdderContext } from '../step-adder.context';

export function useShareStepAdder(adder: StepAdder | null): void {
  const shareStepAdder = useContext(StepAdderContext);
  const shareWhileFocused = useCallback(() => {
    shareStepAdder(adder);
    return () => shareStepAdder(null);
  }, [shareStepAdder, adder]);
  useFocusEffect(shareWhileFocused);
}

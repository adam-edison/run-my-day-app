import { createContext } from 'react';

import type { StepAdder } from '../task/step-adder.domain';

export const StepAdderContext = createContext<(adder: StepAdder | null) => void>(() => undefined);

export const HasStepAdderContext = createContext(false);

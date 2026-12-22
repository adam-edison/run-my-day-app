import type { RoutineRunActor } from '@run-my-day/core/routine-run';
import { createContext } from 'react';

export const RoutineRunContext = createContext<RoutineRunActor | null>(null);

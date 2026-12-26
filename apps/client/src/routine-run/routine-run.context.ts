import type { RoutineRunActor } from '@run-my-day/core/routine-run';
import { createContext } from 'react';

import type { RunPage, RunScreenOn } from './routine-run.domain';

export const RoutineRunContext = createContext<RoutineRunActor | null>(null);

export const RunScreenOnContext = createContext<RunScreenOn | null>(null);

export const RunPageContext = createContext<RunPage | null>(null);

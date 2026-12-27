import type { RunListActor } from '@run-my-day/core/routine-run';
import { createContext } from 'react';

import type { RunPage } from './routine-run.domain';

export const RoutineRunContext = createContext<RunListActor | null>(null);

export const RunPageContext = createContext<RunPage | null>(null);

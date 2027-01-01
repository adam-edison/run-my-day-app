import { createContext } from 'react';

import type { AddLeaveGuard } from './leave-guards.domain';

export const LeaveGuardsContext = createContext<AddLeaveGuard>(() => () => undefined);

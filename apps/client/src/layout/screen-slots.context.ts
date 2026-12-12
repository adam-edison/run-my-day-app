import { createContext } from 'react';

import type { ScreenSlots } from './layout.domain';

export const ScreenSlotsContext = createContext<ScreenSlots | null>(null);

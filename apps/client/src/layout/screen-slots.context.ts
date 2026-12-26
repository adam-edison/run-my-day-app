import { createContext } from 'react';

import type { ScreenSlots } from './screen.domain';

export const ScreenSlotsContext = createContext<ScreenSlots | null>(null);

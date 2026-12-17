import { createContext, type RefObject } from 'react';

import type { ViewElement } from './layout.domain';

export const ChosenMenuItemContext = createContext<RefObject<ViewElement | null> | null>(null);

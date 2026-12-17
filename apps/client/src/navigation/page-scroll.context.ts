import type { PageScroll } from '@run-my-day/core/bottom-bar';
import { createContext } from 'react';

export const PageScrollContext = createContext<(scroll: PageScroll) => void>(() => undefined);

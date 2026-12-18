import { createContext } from 'react';

import type { ScreenListPage } from './navigation.domain';

export const ScreenListContext = createContext<ScreenListPage | null>(null);

import { createContext } from 'react';

import type { BottomBarSpace } from './navigation.domain';

export const BottomBarSpaceContext = createContext<BottomBarSpace>({ height: 0, isShown: false });

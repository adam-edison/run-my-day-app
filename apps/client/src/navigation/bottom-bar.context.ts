import { createContext } from 'react';

export const BottomBarContext = createContext<(isHidden: boolean) => void>(() => undefined);

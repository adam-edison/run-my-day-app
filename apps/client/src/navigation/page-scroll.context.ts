import { createContext } from 'react';

export const PageScrollContext = createContext<(offset: number) => void>(() => undefined);

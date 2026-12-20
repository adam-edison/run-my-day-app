import { createContext } from 'react';

export const PageScrollContext = createContext<(offset: number, distanceToEnd: number) => void>(
  () => undefined
);

import type { PageArea } from '@run-my-day/core/area-pages';
import { createContext } from 'react';

export const ShownAreaContext = createContext<PageArea>('none');

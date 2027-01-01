import { type AreaMemory, emptyAreaMemory } from '@run-my-day/core/area-pages';
import { createContext } from 'react';

export const AreaMemoryContext = createContext<AreaMemory>(emptyAreaMemory);

import type { SyncState } from '@run-my-day/core/sync';
import { createContext } from 'react';

export const SyncStateContext = createContext<SyncState>({ phase: 'idle', isOffline: false });

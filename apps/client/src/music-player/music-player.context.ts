import type { MusicPlayerActor } from '@run-my-day/core/music-player';
import { createContext } from 'react';

export const MusicPlayerContext = createContext<MusicPlayerActor | null>(null);

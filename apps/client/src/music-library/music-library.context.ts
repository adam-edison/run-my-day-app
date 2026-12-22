import type { MusicLibraryActor } from '@run-my-day/core/music-library-screen';
import { createContext } from 'react';

export const MusicLibraryContext = createContext<MusicLibraryActor | null>(null);

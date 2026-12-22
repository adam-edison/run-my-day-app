import type { ActorRefFrom } from 'xstate';

import type { createMusicLibraryScreenMachine } from './music-library-screen.machine';

export type MusicLibraryActor = ActorRefFrom<ReturnType<typeof createMusicLibraryScreenMachine>>;

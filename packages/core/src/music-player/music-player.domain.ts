import type { ActorRefFrom, SnapshotFrom } from 'xstate';

import type { CatalogTrack } from '../music-library/music-library.domain';
import type {
  MusicFile,
  MusicQueue,
  MusicSource,
  PlaylistRequest,
  QueuedTrack,
} from '../music-queue/music-queue.domain';
import type { RoutineRunState } from '../routine-run/routine-run.domain';
import type { createMusicPlayerMachine } from './music-player.machine';

export interface MusicPlace {
  index: number;
  seconds: number;
  isHeldByRun: boolean;
}

export interface SavedMusic extends MusicPlace {
  source: MusicSource;
  tracks: QueuedTrack[];
}

export interface MusicStoreInterface {
  readMusic(): Promise<SavedMusic[]>;
  saveTracks(music: Pick<SavedMusic, 'source' | 'tracks'>): Promise<void>;
  savePlace(place: MusicPlace): Promise<void>;
  removeMusic(): Promise<void>;
}

export interface SoundRequest {
  file: MusicFile;
  seconds: number;
}

export type SoundReport =
  | { type: 'soundPlaying' }
  | { type: 'soundPaused' }
  | { type: 'soundMoved'; seconds: number }
  | { type: 'soundEnded' }
  | { type: 'fileUnplayable' }
  | { type: 'accessRefused' };

export type SoundCommand =
  { type: 'pause' } | { type: 'resume' } | { type: 'seek'; seconds: number };

export interface StartedSound {
  send(command: SoundCommand): void;
  stop(): void;
}

export interface MusicSoundInterface {
  start(request: SoundRequest, report: (event: SoundReport) => void): StartedSound;
}

export interface MusicPlayerPorts {
  catalog: { listTracks(): Promise<CatalogTrack[]> };
  sound: MusicSoundInterface;
  store: MusicStoreInterface;
  random: () => number;
}

export type MusicMessage =
  'emptyPlaylist' | 'noFiles' | 'catalogUnread' | 'nothingPlays' | 'noAccess';

export interface MusicPlayerContext {
  queue: MusicQueue;
  seconds: number;
  hasPlayed: boolean;
  isHeldByRun: boolean;
  savedTracks: QueuedTrack[] | null;
  request: PlaylistRequest | null;
  message: MusicMessage | null;
}

export type MusicPlayerEvent =
  | { type: 'opened' }
  | { type: 'closed' }
  | { type: 'musicRead'; music: SavedMusic[] }
  | { type: 'tracksRequested'; tracks: CatalogTrack[]; index: number }
  | { type: 'playlistRequested'; playlist: PlaylistRequest }
  | { type: 'queueReady'; queue: MusicQueue }
  | { type: 'nothingMatched' }
  | { type: 'matchFailed' }
  | { type: 'playRequested' }
  | { type: 'pauseRequested' }
  | { type: 'nextRequested' }
  | { type: 'previousRequested' }
  | { type: 'trackChosen'; index: number }
  | { type: 'seekRequested'; seconds: number }
  | { type: 'runPaused' }
  | { type: 'runResumed' }
  | { type: 'runEnded' }
  | { type: 'pageHidden' }
  | { type: 'messageClosed' }
  | SoundReport;

export interface MusicPlayerMachineTypes {
  context: MusicPlayerContext;
  events: MusicPlayerEvent;
}

export type RunMoment = Pick<RoutineRunState, 'routineId' | 'phase'>;

export interface NextTrack {
  queued: QueuedTrack;
  index: number;
}

export interface MusicPlayerState {
  current: QueuedTrack | null;
  source: MusicSource;
  isPlaying: boolean;
  nextTracks: NextTrack[];
  message: MusicMessage | null;
}

export type MusicPlayerActor = ActorRefFrom<ReturnType<typeof createMusicPlayerMachine>>;

export type MusicPlayerSnapshot = SnapshotFrom<ReturnType<typeof createMusicPlayerMachine>>;

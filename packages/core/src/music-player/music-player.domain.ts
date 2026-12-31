import type { ActorRefFrom, SnapshotFrom } from 'xstate';

import type { CatalogTrack } from '../music-library/music-library.domain';
import type {
  MusicFile,
  MusicQueue,
  MusicSource,
  PlaylistRequest,
  QueuedTrack,
} from '../music-queue/music-queue.domain';
import type { GoingRun } from '../routine-run/run-list.domain';
import type { LibraryFilesInterface } from '../track-file/track-file.domain';
import type { TrackPlayRecorderInterface } from '../track-play/track-play.domain';
import type { createMusicPlayerMachine } from './music-player.machine';

export type MusicRun = Pick<GoingRun, 'runId' | 'phase'>;

export interface HeardPart {
  seconds: number;
  heardSeconds: number;
  isPlayRecorded: boolean;
}

export interface MusicPlace extends HeardPart {
  index: number;
  heldByRun: string | null;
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
  | { type: 'soundJumped'; seconds: number }
  | { type: 'soundEnded' }
  | { type: 'fileUnplayable' }
  | { type: 'fileGone' }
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

export interface PlayableLibraryInterface extends LibraryFilesInterface {
  forgetFile(file: MusicFile): Promise<void>;
  restoreFile(file: MusicFile): Promise<void>;
}

export interface MusicPlayerPorts {
  catalog: PlayableLibraryInterface;
  trackPlays: TrackPlayRecorderInterface;
  sound: MusicSoundInterface;
  store: MusicStoreInterface;
  random: () => number;
}

export type FixedMusicMessage =
  | 'emptyPlaylist'
  | 'noMusic'
  | 'noFiles'
  | 'noFilesFromHere'
  | 'catalogUnread'
  | 'nothingPlays'
  | 'noAccess';

export type MusicMessage = FixedMusicMessage | { type: 'fileMissing'; title: string };

export interface MusicPlayerContext extends HeardPart {
  queue: MusicQueue;
  hasPlayed: boolean;
  isRestored: boolean;
  heldByRun: string | null;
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
  | { type: 'queueReady'; queue: MusicQueue; message: MusicMessage | null }
  | { type: 'matchFailed'; message: MusicMessage }
  | { type: 'playRequested' }
  | { type: 'pauseRequested' }
  | { type: 'nextRequested' }
  | { type: 'previousRequested' }
  | { type: 'seekRequested'; seconds: number }
  | { type: 'runPaused'; runId: string }
  | { type: 'runResumed'; runId: string }
  | { type: 'runEnded'; runId: string }
  | { type: 'pageHidden' }
  | { type: 'messageClosed' }
  | SoundReport;

export interface MusicPlayerMachineTypes {
  context: MusicPlayerContext;
  events: MusicPlayerEvent;
}

export interface MusicPlayerState {
  current: QueuedTrack | null;
  source: MusicSource;
  isPlaying: boolean;
  message: MusicMessage | null;
}

export type MusicPlayerActor = ActorRefFrom<ReturnType<typeof createMusicPlayerMachine>>;

export type MusicPlayerSnapshot = SnapshotFrom<ReturnType<typeof createMusicPlayerMachine>>;

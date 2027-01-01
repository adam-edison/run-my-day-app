import type { ActorRefFrom, SnapshotFrom } from 'xstate';

import type { CatalogTrack } from '../music-library/music-library.domain';
import type {
  MusicFile,
  MusicQueue,
  MusicSource,
  PlaylistRequest,
  QueuedTrack,
} from '../music-queue/music-queue.domain';
import type { PlaylistApiInterface } from '../playlist/playlist.domain';
import type { AnnouncementMusic } from '../run-music/announcement-music.domain';
import type { MusicLayer, RunMusic } from '../run-music/run-music.domain';
import type { LibraryFilesInterface } from '../track-file/track-file.domain';
import type { TrackPlayRecorderInterface } from '../track-play/track-play.domain';
import type { createMusicPlayerMachine } from './music-player.machine';

export interface HeardPart {
  seconds: number;
  heardSeconds: number;
  isPlayRecorded: boolean;
}

export interface MusicPlace extends HeardPart {
  layerKey: string | null;
  index: number;
  heldByRun: string | null;
  isWanted: boolean;
}

export type QueuedMusic = Pick<SavedMusic, 'layerKey' | 'source' | 'tracks'>;

export interface SavedMusic extends MusicPlace {
  source: MusicSource;
  tracks: QueuedTrack[];
}

export interface MusicStoreInterface {
  readMusic(): Promise<SavedMusic[]>;
  saveTracks(music: QueuedMusic): Promise<void>;
  savePlace(place: MusicPlace): Promise<void>;
  removeMusic(layerKey: string | null): Promise<void>;
  clearMusic(): Promise<void>;
}

export interface SoundRequest {
  file: MusicFile;
  seconds: number;
  volume: number;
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
  | { type: 'pause' }
  | { type: 'resume' }
  | { type: 'seek'; seconds: number }
  | { type: 'hold' }
  | { type: 'release'; rewindSeconds: number };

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
  playlists: Pick<PlaylistApiInterface, 'getPlaylist'>;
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
  | 'playlistUnread'
  | 'runPlaying'
  | 'nothingPlays'
  | 'noAccess';

export type MusicMessage = FixedMusicMessage | { type: 'fileMissing'; title: string };

export interface PlayedMusic extends HeardPart {
  queue: MusicQueue;
  hasPlayed: boolean;
  isRestored: boolean;
  isWanted: boolean;
  heldByRun: string | null;
  savedTracks: QueuedTrack[] | null;
}

export interface ParkedMusic extends PlayedMusic {
  layerKey: string | null;
}

export type MusicRequest =
  { type: 'own'; playlist: PlaylistRequest } | { type: 'layer'; layer: MusicLayer };

export interface LayerPlace {
  key: string | null;
  topKey: string | null;
  isAudible: boolean;
}

export interface MusicPlayerContext extends ParkedMusic {
  parked: ParkedMusic[];
  run: RunMusic | null;
  nextRun: RunMusic | null;
  topKey: string | null;
  isAudible: boolean;
  pausedBy: 'user' | 'reload' | null;
  wasPlaying: boolean;
  request: MusicRequest | null;
  message: MusicMessage | null;
  voice: AnnouncementMusic | null;
}

export interface RunMusicChange {
  context: MusicPlayerContext;
  isSwitched: boolean;
  isStopped: boolean;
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
  | { type: 'runMusicChanged'; run: RunMusic }
  | { type: 'sleepStarted' }
  | { type: 'voiceStarted'; music: AnnouncementMusic }
  | { type: 'voiceEnded'; rewindSeconds: number }
  | { type: 'pageHidden' }
  | { type: 'messageClosed' }
  | SoundReport;

export interface MusicPlayerMachineTypes {
  context: MusicPlayerContext;
  events: MusicPlayerEvent;
}

export type MusicContextInput = Pick<MusicPlayerMachineTypes, 'context'>;

export type RunMusicPieceInput = MusicContextInput & {
  event: MusicPlayerEvent;
};

export interface MusicPlayerState {
  current: QueuedTrack | null;
  source: MusicSource;
  isPlaying: boolean;
  isAppSpeaking: boolean;
  message: MusicMessage | null;
}

export type MusicPlayerActor = ActorRefFrom<ReturnType<typeof createMusicPlayerMachine>>;

export type MusicPlayerSnapshot = SnapshotFrom<ReturnType<typeof createMusicPlayerMachine>>;

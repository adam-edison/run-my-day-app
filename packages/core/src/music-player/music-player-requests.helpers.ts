import { fromCallback } from 'xstate';

import { isQueueOver, toCurrentTrack, toPlaylistQueue } from '../music-queue/music-queue.helpers';
import type { MusicQueue, PlaylistRequest } from '../music-queue/music-queue.domain';
import { fromAttempt } from '../screen/attempt.helpers';
import { toPlaylistTrackTitle } from '../playlist/playlist-track.helpers';
import type { PlaylistTrack } from '../playlist/playlist.domain';
import type { MusicLayer } from '../run-music/run-music.domain';
import { createEntryFileSearch } from '../track-file/track-file.helpers';
import type {
  MusicMessage,
  MusicPlayerContext,
  MusicPlayerEvent,
  MusicPlayerPorts,
  MusicRequest,
  MusicStoreInterface,
  SoundCommand,
  SoundRequest,
} from './music-player.domain';

const RUN_VOLUME = 0.6;
const OWN_VOLUME = 1;

export function createMusicPlayerRequests(ports: MusicPlayerPorts) {
  const { sound, store } = ports;
  return {
    readMusic: fromAttempt<MusicPlayerEvent, unknown>(() => attemptMusicRead(store)),
    matchPlaylist: fromAttempt<MusicPlayerEvent, MusicRequest>((request, signal) =>
      request.type === 'own'
        ? attemptPlaylistMatch(ports, request.playlist)
        : attemptLayerMatch(ports, request.layer, signal)
    ),
    playSound: fromCallback<SoundCommand, SoundRequest>(({ input, sendBack, receive }) => {
      const started = sound.start(input, sendBack);
      receive(command => started.send(command));
      return () => started.stop();
    }),
  };
}

export function toMusicRequest({ request }: MusicPlayerContext): MusicRequest {
  if (request === null) {
    throw new Error('Only requested music can be matched.');
  }

  return request;
}

export function toSoundRequest({ queue, seconds, layerKey }: MusicPlayerContext): SoundRequest {
  const { file } = toCurrentTrack(queue);
  return { file, seconds, volume: layerKey === null ? OWN_VOLUME : RUN_VOLUME };
}

export function toFileMissingMessage(track: PlaylistTrack): MusicMessage {
  return { type: 'fileMissing', title: toPlaylistTrackTitle(track) };
}

export function writeMusic(write: () => Promise<void>): void {
  void attemptWrite(write);
}

async function attemptWrite(write: () => Promise<void>): Promise<void> {
  try {
    await write();
  } catch {
    return;
  }
}

async function attemptMusicRead(store: MusicStoreInterface): Promise<MusicPlayerEvent> {
  try {
    const music = await store.readMusic();
    return { type: 'musicRead', music };
  } catch {
    return { type: 'musicRead', music: [] };
  }
}

async function attemptLayerMatch(
  ports: MusicPlayerPorts,
  { music }: MusicLayer,
  signal: AbortSignal
): Promise<MusicPlayerEvent> {
  if (music.type === 'track') {
    return attemptTrackMatch(ports, music.track);
  }

  if (music.type === 'silence') {
    throw new Error('Silence has no tracks to match.');
  }

  try {
    const result = await ports.playlists.getPlaylist({ id: music.playlistId }, signal);

    if (result.type !== 'loaded') {
      return { type: 'matchFailed', message: 'playlistUnread' };
    }

    const { id, order, entries } = result.playlist;
    const places = entries.map(({ id: key, track }) => ({ key, track }));
    return places.length === 0
      ? { type: 'matchFailed', message: 'emptyPlaylist' }
      : await attemptPlaylistMatch(ports, { id, order, places, startKey: null });
  } catch {
    return { type: 'matchFailed', message: 'playlistUnread' };
  }
}

async function attemptTrackMatch(
  ports: MusicPlayerPorts,
  track: PlaylistTrack
): Promise<MusicPlayerEvent> {
  const places = [{ key: track.fileName, track }];
  const request = { id: '', order: 'inOrder' as const, places, startKey: null };
  const match = await attemptPlaylistMatch(ports, request);

  if (match.type === 'matchFailed' && match.message === 'noFiles') {
    return { ...match, message: toFileMissingMessage(track) };
  }

  return match.type === 'queueReady' ? { ...match, queue: toLibrarySource(match.queue) } : match;
}

function toLibrarySource(queue: MusicQueue): MusicQueue {
  return { ...queue, source: { type: 'library' } };
}

async function attemptPlaylistMatch(
  { catalog, random }: Pick<MusicPlayerPorts, 'catalog' | 'random'>,
  request: PlaylistRequest
): Promise<MusicPlayerEvent> {
  try {
    const [tracks, savedFiles] = await Promise.all([
      catalog.listPlayableTracks(),
      catalog.listTrackFiles(),
    ]);

    if (tracks.length === 0) {
      return { type: 'matchFailed', message: 'noMusic' };
    }

    const findEntryFile = createEntryFileSearch({ savedFiles, tracks });
    const found = request.places.map(({ key, track }) => {
      const entryFile = findEntryFile({ id: key, track });
      return { key, ...entryFile };
    });
    const pairs = found.flatMap(({ key, file }) => (file === null ? [] : [[key, file] as const]));
    const queue = toPlaylistQueue({ ...request, files: new Map(pairs), random });

    if (!isQueueOver(queue)) {
      const missing = found.find(({ key, file }) => key === request.startKey && file === null);
      const skipped = missing === undefined ? null : toFileMissingMessage(missing.shownTrack);
      return { type: 'queueReady', queue, message: skipped };
    }

    const message = queue.tracks.length === 0 ? 'noFiles' : 'noFilesFromHere';
    return { type: 'matchFailed', message };
  } catch {
    return { type: 'matchFailed', message: 'catalogUnread' };
  }
}

import { fromCallback } from 'xstate';

import { isQueueOver, toCurrentTrack, toPlaylistQueue } from '../music-queue/music-queue.helpers';
import type { PlaylistRequest } from '../music-queue/music-queue.domain';
import { fromAttempt } from '../screen/attempt.helpers';
import { findPlaylistFiles } from '../track-file/track-file.helpers';
import type {
  MusicPlayerContext,
  MusicPlayerEvent,
  MusicPlayerPorts,
  MusicStoreInterface,
  SoundCommand,
  SoundRequest,
} from './music-player.domain';

export function createMusicPlayerRequests({ catalog, sound, store, random }: MusicPlayerPorts) {
  return {
    readMusic: fromAttempt<MusicPlayerEvent, unknown>(() => attemptMusicRead(store)),
    matchPlaylist: fromAttempt<MusicPlayerEvent, PlaylistRequest>(request =>
      attemptPlaylistMatch({ catalog, random }, request)
    ),
    playSound: fromCallback<SoundCommand, SoundRequest>(({ input, sendBack, receive }) => {
      const started = sound.start(input, sendBack);
      receive(command => started.send(command));
      return () => started.stop();
    }),
  };
}

export function toPlaylistRequest({ request }: MusicPlayerContext): PlaylistRequest {
  if (request === null) {
    throw new Error('Only a requested playlist can be matched.');
  }

  return request;
}

export function toSoundRequest({ queue, seconds }: MusicPlayerContext): SoundRequest {
  const { file } = toCurrentTrack(queue);
  return { file, seconds };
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

async function attemptPlaylistMatch(
  { catalog, random }: Pick<MusicPlayerPorts, 'catalog' | 'random'>,
  request: PlaylistRequest
): Promise<MusicPlayerEvent> {
  try {
    const [tracks, savedFiles] = await Promise.all([
      catalog.listTracks(),
      catalog.listTrackFiles(),
    ]);

    if (tracks.length === 0) {
      return { type: 'matchFailed', message: 'noMusic' };
    }

    const entries = request.places.map(({ key, track }) => ({ id: key, track }));
    const files = findPlaylistFiles({ entries, savedFiles, tracks });
    const queue = toPlaylistQueue({ ...request, files, random });

    if (!isQueueOver(queue)) {
      return { type: 'queueReady', queue };
    }

    const message = queue.tracks.length === 0 ? 'noFiles' : 'noFilesFromHere';
    return { type: 'matchFailed', message };
  } catch {
    return { type: 'matchFailed', message: 'catalogUnread' };
  }
}

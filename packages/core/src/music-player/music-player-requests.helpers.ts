import { fromCallback } from 'xstate';

import { isQueueOver, toPlaylistQueue } from '../music-queue/music-queue.helpers';
import type { PlaylistRequest } from '../music-queue/music-queue.domain';
import { fromAttempt } from '../screen/attempt.helpers';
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
  const current = queue.tracks[queue.index];

  if (current === undefined) {
    throw new Error('Only a track of the queue can play.');
  }

  return { file: current.file, seconds };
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
    const tracks = await catalog.listTracks();
    const queue = toPlaylistQueue({ ...request, catalog: tracks, random });

    if (!isQueueOver(queue)) {
      return { type: 'queueReady', queue };
    }

    const message = queue.tracks.length === 0 ? 'noFiles' : 'noFilesFromHere';
    return { type: 'matchFailed', message };
  } catch {
    return { type: 'matchFailed', message: 'catalogUnread' };
  }
}

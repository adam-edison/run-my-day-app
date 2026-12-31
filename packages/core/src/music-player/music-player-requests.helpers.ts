import { fromCallback } from 'xstate';

import { isQueueOver, toCurrentTrack, toPlaylistQueue } from '../music-queue/music-queue.helpers';
import type { PlaylistRequest } from '../music-queue/music-queue.domain';
import { fromAttempt } from '../screen/attempt.helpers';
import { toPlaylistTrackTitle } from '../playlist/playlist-track.helpers';
import type { PlaylistTrack } from '../playlist/playlist.domain';
import { createEntryFileSearch } from '../track-file/track-file.helpers';
import type {
  MusicMessage,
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

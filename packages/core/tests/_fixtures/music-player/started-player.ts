import { createActor, waitFor } from 'xstate';

import type { CatalogTrack } from '../../../src/music-library/music-library';
import {
  createMusicPlayerMachine,
  type MusicPlayerActor,
  type MusicPlace,
  type QueuedMusic,
  type SavedMusic,
  type SoundCommand,
  type SoundReport,
  type SoundRequest,
  toMusicPlayerState,
} from '../../../src/music-player/music-player';
import type { Playlist, PlaylistTrack } from '../../../src/playlist/playlist';
import type { RunMusic } from '../../../src/run-music/run-music';
import type { TrackFile } from '../../../src/track-file/track-file';

export class MusicStoreFake {
  private music: SavedMusic[] = [];

  get saved(): SavedMusic | null {
    return this.music.find(({ layerKey }) => layerKey === null) ?? null;
  }

  get savedLayerKeys(): (string | null)[] {
    return this.music.map(({ layerKey }) => layerKey);
  }

  async readMusic(): Promise<SavedMusic[]> {
    return this.music;
  }

  async saveTracks(queued: QueuedMusic): Promise<void> {
    const nothingHeard = { seconds: 0, heardSeconds: 0, isPlayRecorded: false };
    const place = { index: 0, ...nothingHeard, heldByRun: null, isWanted: false };
    const others = this.music.filter(({ layerKey }) => layerKey !== queued.layerKey);
    this.music = [...others, { ...place, ...queued }];
  }

  async savePlace(place: MusicPlace): Promise<void> {
    this.music = this.music.map(music =>
      music.layerKey === place.layerKey ? { ...music, ...place } : music
    );
  }

  async clearMusic(): Promise<void> {
    this.music = [];
  }

  async removeMusic(removedKey: string | null): Promise<void> {
    this.music = this.music.filter(({ layerKey }) => layerKey !== removedKey);
  }
}

export function toRun(phase: RunMusic['phase'], runIds: string[], run: Partial<RunMusic> = {}) {
  const music = { isContinued: false, isWaiting: false, layers: [], ...run };
  return { type: 'runMusicChanged' as const, run: { phase, runIds, ...music } };
}

export async function startMusicPlayer({
  catalog = [],
  listTracks = async () => catalog,
  savedFiles = [],
  playlists = [],
  store = new MusicStoreFake(),
  firstRun,
}: {
  catalog?: CatalogTrack[];
  listTracks?: () => Promise<CatalogTrack[]>;
  savedFiles?: TrackFile[];
  playlists?: Playlist[];
  store?: MusicStoreFake;
  firstRun?: ReturnType<typeof toRun>;
} = {}) {
  const started: SoundRequest[] = [];
  const commands: string[] = [];
  const sent: SoundCommand[] = [];
  const forgotten: string[] = [];
  const restored: string[] = [];
  const plays: PlaylistTrack[] = [];
  const reports: ((event: SoundReport) => void)[] = [];
  const machine = createMusicPlayerMachine({
    catalog: {
      listPlayableTracks: listTracks,
      listTrackFiles: async () => savedFiles,
      async forgetFile(file) {
        forgotten.push(file.path);
      },
      async restoreFile(file) {
        restored.push(file.path);
      },
    },
    playlists: {
      async getPlaylist({ id }) {
        const playlist = playlists.find(candidate => candidate.id === id);
        return playlist === undefined
          ? { type: 'rejected', rejection: 'notFound' }
          : { type: 'loaded', playlist };
      },
    },
    trackPlays: {
      async recordPlay(track) {
        plays.push(track);
      },
    },
    sound: {
      start(request, report) {
        started.push(request);
        reports.push(report);
        return {
          send(command) {
            commands.push(command.type);
            sent.push(command);
          },
          stop: () => commands.push('stop'),
        };
      },
    },
    store,
    random: () => 0.5,
  });
  const actor = createActor(machine).start();
  actor.send({ type: 'opened' });

  if (firstRun !== undefined) {
    actor.send(firstRun);
  }

  await waitFor(actor, snapshot => !snapshot.matches({ open: { music: 'restoring' } }));
  return {
    actor,
    store,
    started,
    commands,
    sent,
    forgotten,
    restored,
    plays,
    report: (event: SoundReport) => reports.at(-1)?.(event),
  };
}

export function readMusic(actor: MusicPlayerActor) {
  const snapshot = actor.getSnapshot();
  const { current, isPlaying, message } = toMusicPlayerState(snapshot);
  return {
    title: current?.track.title ?? null,
    isPlaying,
    seconds: snapshot.context.seconds,
    message,
  };
}

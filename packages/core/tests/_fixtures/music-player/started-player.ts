import { createActor, waitFor } from 'xstate';

import type { CatalogTrack } from '../../../src/music-library/music-library';
import {
  createMusicPlayerMachine,
  type MusicPlayerActor,
  type MusicPlace,
  type SavedMusic,
  type SoundReport,
  type SoundRequest,
  toMusicPlayerState,
} from '../../../src/music-player/music-player';
import type { PlaylistTrack } from '../../../src/playlist/playlist';
import type { TrackFile } from '../../../src/track-file/track-file';

export class MusicStoreFake {
  saved: SavedMusic | null;

  constructor(saved: SavedMusic | null = null) {
    this.saved = saved;
  }

  async readMusic(): Promise<SavedMusic[]> {
    return this.saved === null ? [] : [this.saved];
  }

  async saveTracks({ source, tracks }: Pick<SavedMusic, 'source' | 'tracks'>): Promise<void> {
    const nothingHeard = { seconds: 0, heardSeconds: 0, isPlayRecorded: false };
    this.saved = { index: 0, ...nothingHeard, heldByRun: null, source, tracks };
  }

  async savePlace(place: MusicPlace): Promise<void> {
    this.saved = this.saved === null ? null : { ...this.saved, ...place };
  }

  async removeMusic(): Promise<void> {
    this.saved = null;
  }
}

export async function startMusicPlayer({
  catalog = [],
  listTracks = async () => catalog,
  savedFiles = [],
  store = new MusicStoreFake(),
}: {
  catalog?: CatalogTrack[];
  listTracks?: () => Promise<CatalogTrack[]>;
  savedFiles?: TrackFile[];
  store?: MusicStoreFake;
} = {}) {
  const started: SoundRequest[] = [];
  const commands: string[] = [];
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
          send: command => commands.push(command.type),
          stop: () => commands.push('stop'),
        };
      },
    },
    store,
    random: () => 0.5,
  });
  const actor = createActor(machine).start();
  actor.send({ type: 'opened' });
  await waitFor(actor, snapshot => !snapshot.matches({ open: { music: 'restoring' } }));
  return {
    actor,
    store,
    started,
    commands,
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

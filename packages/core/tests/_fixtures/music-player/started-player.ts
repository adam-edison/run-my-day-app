import { createActor, waitFor } from 'xstate';

import type { CatalogTrack } from '../../../src/music-library/music-library';
import {
  createMusicPlayerMachine,
  type MusicPlayerActor,
  type SavedMusic,
  type SoundReport,
  type SoundRequest,
  toMusicPlayerState,
} from '../../../src/music-player/music-player';

export class MusicStoreFake {
  saved: SavedMusic | null;

  constructor(saved: SavedMusic | null = null) {
    this.saved = saved;
  }

  async readMusic(): Promise<SavedMusic[]> {
    return this.saved === null ? [] : [this.saved];
  }

  async saveTracks({ source, tracks }: Pick<SavedMusic, 'source' | 'tracks'>): Promise<void> {
    this.saved = { index: 0, seconds: 0, isHeldByRun: false, source, tracks };
  }

  async savePlace(place: Pick<SavedMusic, 'index' | 'seconds' | 'isHeldByRun'>): Promise<void> {
    this.saved = this.saved === null ? null : { ...this.saved, ...place };
  }

  async removeMusic(): Promise<void> {
    this.saved = null;
  }
}

export async function startMusicPlayer({
  catalog = [],
  listTracks = async () => catalog,
  store = new MusicStoreFake(),
}: {
  catalog?: CatalogTrack[];
  listTracks?: () => Promise<CatalogTrack[]>;
  store?: MusicStoreFake;
} = {}) {
  const started: SoundRequest[] = [];
  const commands: string[] = [];
  const reports: ((event: SoundReport) => void)[] = [];
  const machine = createMusicPlayerMachine({
    catalog: { listTracks },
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

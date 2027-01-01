import { assertEvent } from 'xstate';

import { isQueueOver } from '../music-queue/music-queue.helpers';
import { writeMusic } from './music-player-requests.helpers';
import type {
  MusicContextInput,
  MusicPlace,
  MusicPlayerContext,
  MusicStoreInterface,
  ParkedMusic,
  RunMusicChange,
  RunMusicPieceInput,
} from './music-player.domain';
import {
  isMusicWanted,
  isOwnMusicSilenced,
  isPlayWanted,
  isRunPlaying,
  toRunMusicChange,
} from './run-music-change.helpers';

export const runMusicGuards = {
  isOwnMusic: ({ context }: MusicContextInput) => context.layerKey === null,
  isRunPlaying: ({ context }: MusicContextInput) => isRunPlaying(context),
  isOwnMusicSilenced: ({ context }: MusicContextInput) => isOwnMusicSilenced(context),
  isLoadedSilently: ({ context }: MusicContextInput) =>
    context.request?.type === 'layer' && !isMusicWanted(context),
  isMusicStarted: (input: RunMusicPieceInput) => {
    const { isSwitched, context } = readRunMusicChange(input);
    return !isSwitched && isMusicWanted(context);
  },
  isMusicStopped: (input: RunMusicPieceInput) => {
    const { isSwitched, isStopped } = readRunMusicChange(input);
    return !isSwitched && isStopped;
  },
  isSwitchedToSound: (input: RunMusicPieceInput) => {
    const { isSwitched, context } = readRunMusicChange(input);
    return isSwitched && !isQueueOver(context.queue) && isMusicWanted(context);
  },
  isSwitchedToHeld: (input: RunMusicPieceInput) => {
    const { isSwitched, context } = readRunMusicChange(input);
    return isSwitched && !isQueueOver(context.queue);
  },
  isSwitched: (input: RunMusicPieceInput) => readRunMusicChange(input).isSwitched,
  isOwnRequestOver: ({ context, event }: RunMusicPieceInput) => {
    assertEvent(event, 'runMusicChanged');
    const isResumed = context.run?.phase === 'paused' && event.run.phase === 'running';
    return isResumed && context.request?.type === 'own';
  },
  isLayerRequested: (input: RunMusicPieceInput) => {
    const { isSwitched, context } = readRunMusicChange(input);
    return isSwitched && context.request !== null;
  },
};

export function createMusicSaves(store: MusicStoreInterface) {
  return {
    saveTracks: ({ context: { layerKey, queue, savedTracks } }: MusicContextInput) => {
      if (queue.tracks !== savedTracks) {
        const { source, tracks } = queue;
        writeMusic(() => store.saveTracks({ layerKey, source, tracks }));
      }
    },
    savePlace: ({ context }: MusicContextInput) => {
      const place = toMusicPlace({ ...context, isWanted: isPlayWanted(context) });
      writeMusic(() => store.savePlace(place));
    },
    saveOwnPlace: ({ context }: MusicContextInput) => {
      const own = [context, ...context.parked].find(({ layerKey }) => layerKey === null);

      if (own !== undefined && !isQueueOver(own.queue)) {
        const place = toMusicPlace(own);
        writeMusic(() => store.savePlace(place));
      }
    },
    saveSwitch: (input: RunMusicPieceInput) => {
      const { context } = readRunMusicChange(input);
      const kept = [context, ...context.parked];
      const listed = [input.context, ...input.context.parked];
      const left = listed.filter(music =>
        kept.every(({ layerKey }) => layerKey !== music.layerKey)
      );
      left.forEach(({ layerKey }) => writeMusic(() => store.removeMusic(layerKey)));
      context.parked.forEach(music => {
        const place = toMusicPlace(music);
        writeMusic(() => store.savePlace(place));
      });
    },
    removeMusic: ({ context }: MusicContextInput) =>
      writeMusic(() => store.removeMusic(context.layerKey)),
  };
}

export function readRunMusicChange({ context, event }: RunMusicPieceInput): RunMusicChange {
  assertEvent(event, 'runMusicChanged');
  return toRunMusicChange(context, event.run);
}

export function toRestoredMusic({ event }: RunMusicPieceInput): Partial<MusicPlayerContext> {
  assertEvent(event, 'musicRead');
  const restored = event.music.map(({ source, tracks, index, ...place }) => ({
    ...place,
    queue: { source, tracks, index },
    savedTracks: tracks,
    hasPlayed: false,
    isRestored: true,
  }));
  const own = restored.find(({ layerKey }) => layerKey === null);
  const parked = restored.filter(({ layerKey }) => layerKey !== null);
  return { ...own, parked, wasPlaying: own?.isWanted === true, isWanted: false };
}

function toMusicPlace(music: ParkedMusic): MusicPlace {
  const { layerKey, queue, seconds, heardSeconds, isPlayRecorded, heldByRun, isWanted } = music;
  const heardPart = { seconds, heardSeconds, isPlayRecorded };
  return { layerKey, index: queue.index, ...heardPart, heldByRun, isWanted };
}

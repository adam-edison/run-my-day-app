import { isQueueOver } from '../music-queue/music-queue.helpers';
import type { MusicLayer, RunMusic } from '../run-music/run-music.domain';
import { nothingHeard } from './heard-part.helpers';
import type {
  LayerPlace,
  MusicPlayerContext,
  ParkedMusic,
  PlayedMusic,
  RunMusicChange,
} from './music-player.domain';

export const emptyMusic = {
  queue: { source: { type: 'library' as const }, tracks: [], index: 0 },
  ...nothingHeard,
  hasPlayed: false,
  isRestored: false,
  savedTracks: null,
  isWanted: false,
  heldByRun: null,
};

export const noMusic: MusicPlayerContext = {
  ...emptyMusic,
  layerKey: null,
  parked: [],
  run: null,
  nextRun: null,
  topKey: null,
  isAudible: true,
  pausedBy: null,
  wasPlaying: false,
  request: null,
  message: null,
  voice: null,
};

export function toRunMusicChange(context: MusicPlayerContext, run: RunMusic): RunMusicChange {
  const started = withRunStart(context, run);
  const ready = withoutEndedHolds(started, run);
  const place = toLayerPlace(ready, run);
  const isSwitched = place.key !== ready.layerKey;
  const switched = isSwitched ? toLayerMusic(ready, run, place.key) : ready;
  const { topKey, isAudible } = place;
  const next = { ...switched, run, topKey, isAudible };
  const isStopped = !isAudible && (context.isAudible || isPlaceChanged(context, run, topKey));
  const isOver = run.phase === 'none' && context.run !== null;
  const after = isOver ? withRunEnd(next, isSwitched) : next;
  return { context: after, isSwitched, isStopped };
}

export function isMusicWanted(context: MusicPlayerContext): boolean {
  const { layerKey, isWanted, isAudible, pausedBy, heldByRun, run } = context;
  const isHeldByOther = heldByRun !== null && heldByRun !== run?.runIds.at(-1);
  return isAudible && pausedBy === null && !isHeldByOther && (layerKey !== null || isWanted);
}

export function isPlayWanted({ layerKey, isWanted, pausedBy }: MusicPlayerContext): boolean {
  return layerKey === null ? isWanted : pausedBy === null;
}

export function withOwnMusic(context: MusicPlayerContext): MusicPlayerContext {
  const parked = toParked(context).filter(({ layerKey }) => layerKey !== null);
  const playing = { layerKey: null, isWanted: true, pausedBy: null };
  return { ...context, ...emptyMusic, ...playing, parked, request: null, message: null };
}

export function withOwnMusicOff(context: MusicPlayerContext): MusicPlayerContext {
  const off = { isWanted: false, heldByRun: null };
  const parked = context.parked.map(music =>
    music.layerKey === null ? { ...music, ...off } : music
  );
  return context.layerKey === null ? { ...context, ...off, parked } : { ...context, parked };
}

export function isRunPlaying({ run }: MusicPlayerContext): boolean {
  return run?.phase === 'running';
}

export function isOwnMusicSilenced(context: MusicPlayerContext): boolean {
  return context.layerKey === null && context.topKey !== null && isRunPlaying(context);
}

function withRunStart(context: MusicPlayerContext, run: RunMusic): MusicPlayerContext {
  if (run.phase === 'none' || isRunGoing(context)) {
    return context;
  }

  if (context.run !== null || !run.isContinued) {
    return { ...context, pausedBy: null };
  }

  const topKey = run.layers.at(-1)?.key;
  const isTopPaused = context.parked.some(music => music.layerKey === topKey && !music.isWanted);
  const pausedBy = run.phase === 'running' || isTopPaused ? 'reload' : null;
  return { ...context, pausedBy, isWanted: context.isWanted || context.wasPlaying };
}

function withRunEnd(context: MusicPlayerContext, isSwitched: boolean): MusicPlayerContext {
  const isPauseOver = isSwitched && context.pausedBy === 'user';
  const ended = isPauseOver ? { ...context, pausedBy: null } : context;
  return { ...ended, isWanted: isMusicWanted(ended) };
}

function isRunGoing({ run }: MusicPlayerContext): boolean {
  return run !== null && run.phase !== 'none';
}

function withoutEndedHolds(context: MusicPlayerContext, run: RunMusic): MusicPlayerContext {
  const pausedRun = context.run?.phase === 'paused' ? context.run.runIds.at(-1) : undefined;
  const isStopped = pausedRun !== undefined && !run.runIds.includes(pausedRun);
  const parked = context.parked.map(music => {
    const released = withoutEndedHold(music, run);
    return isStopped && music.layerKey === null ? { ...released, isWanted: false } : released;
  });
  return { ...withoutEndedHold(context, run), parked };
}

function withoutEndedHold<Music extends PlayedMusic>(music: Music, run: RunMusic): Music {
  const { heldByRun } = music;
  const isEnded = heldByRun !== null && !run.runIds.includes(heldByRun);

  if (isEnded) {
    return { ...music, heldByRun: null, isWanted: false };
  }

  const isResumed = run.phase === 'running' && heldByRun === run.runIds.at(-1);
  return isResumed ? { ...music, heldByRun: null } : music;
}

function toLayerPlace(context: MusicPlayerContext, run: RunMusic): LayerPlace {
  const topKey = toLastKey(run.layers);
  const sounding = run.layers.filter(({ music }) => music.type !== 'silence');
  const key = toLastKey(sounding);

  if (run.phase === 'paused') {
    const isKept = context.run !== null && isLayerLeft(context.layerKey, run.layers);
    return { key: isKept ? context.layerKey : key, topKey, isAudible: false };
  }

  const isAlreadyHeard = key === context.layerKey && context.isAudible;
  const isHeldBack = run.isWaiting && key !== null && !isAlreadyHeard;
  return { key, topKey, isAudible: key === topKey && !isHeldBack };
}

function toLastKey(layers: MusicLayer[]): LayerPlace['key'] {
  return layers.at(-1)?.key ?? null;
}

function toLayerMusic(
  context: MusicPlayerContext,
  { layers }: RunMusic,
  key: string | null
): MusicPlayerContext {
  const left = toParked(context).filter(({ layerKey }) => isLayerLeft(layerKey, layers));
  const parked = left.filter(({ layerKey }) => layerKey !== key);
  const found = left.find(({ layerKey }) => layerKey === key);
  const switched = { ...context, parked, request: null };

  if (found !== undefined) {
    return { ...switched, ...found };
  }

  const layer = layers.find(candidate => candidate.key === key);
  const request = layer === undefined ? null : { type: 'layer' as const, layer };
  return { ...switched, ...emptyMusic, layerKey: key, request };
}

function toParked(context: MusicPlayerContext): ParkedMusic[] {
  const { layerKey, queue, seconds, heardSeconds, isPlayRecorded } = context;
  const { hasPlayed, isRestored, savedTracks, heldByRun } = context;
  const heardPart = { seconds, heardSeconds, isPlayRecorded };
  const kept = { hasPlayed, isRestored, savedTracks, heldByRun, isWanted: isPlayWanted(context) };
  return isQueueOver(queue)
    ? context.parked
    : [...context.parked, { layerKey, queue, ...heardPart, ...kept }];
}

function isLayerLeft(key: string | null, layers: MusicLayer[]): boolean {
  return key === null || layers.some(layer => layer.key === key);
}

function isPlaceChanged(context: MusicPlayerContext, run: RunMusic, topKey: string | null) {
  return context.run?.phase !== run.phase || (run.phase === 'running' && context.topKey !== topKey);
}

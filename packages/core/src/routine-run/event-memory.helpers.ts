import type { BlockPlay } from '../block-run/block-plan.domain';
import { toEndedProgress } from '../block-run/block-steps.helpers';
import { toBlockMoment } from '../block-run/view-entry.helpers';
import type { EventMemory, KeptBlock } from './event-memory.domain';
import { toRunPhase } from './routine-run-state.helpers';
import type { PlayableLists } from './run-block.domain';
import type { ListedRun } from './run-list.domain';

export const emptyEventMemory: EventMemory = { blocks: [], toldEventIds: [] };

export function isSameEvent(
  one: Pick<KeptBlock, 'eventId' | 'blockId'>,
  other: Pick<KeptBlock, 'eventId' | 'blockId'>
): boolean {
  return one.eventId === other.eventId && one.blockId === other.blockId;
}

export function isSameMemory(one: EventMemory, other: EventMemory): boolean {
  return JSON.stringify(one) === JSON.stringify(other);
}

export function toMemoryAfterRuns(
  memory: EventMemory,
  runs: ListedRun[],
  now: number
): EventMemory {
  const blocks = memory.blocks.map(kept => {
    const run = runs.find(({ actor }) => actor.id === kept.runId);
    return run === undefined || kept.state !== 'going' ? kept : toBlockAfterRun(kept, run, now);
  });
  return blocks.every((block, index) => block === memory.blocks[index])
    ? memory
    : { ...memory, blocks };
}

function toBlockAfterRun(kept: KeptBlock, { snapshot }: ListedRun, now: number): KeptBlock {
  const phase = toRunPhase(snapshot);
  const { block, blockLists } = snapshot.context;

  if (block === null || (phase !== 'complete' && phase !== 'stopped')) {
    return kept;
  }

  const { plan, progress } = block;
  const play = { plan, progress };

  if (phase === 'stopped') {
    return { ...kept, state: 'cutOff', play };
  }

  const isListed = blockLists !== null;
  return {
    ...kept,
    state: 'finished',
    play: isListed ? toFinishedPlay(play, blockLists, now) : play,
  };
}

function toFinishedPlay(play: BlockPlay, lists: PlayableLists, now: number): BlockPlay {
  const { plan } = play;
  const moment = toBlockMoment(plan, { ...lists, now: new Date(now).toISOString() });
  return { plan, progress: toEndedProgress(play, moment) };
}

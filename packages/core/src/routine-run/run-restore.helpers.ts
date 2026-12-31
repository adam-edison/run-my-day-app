import { listBlockStarts, toCalendarSchedule } from './calendar-following.helpers';
import type { EventMemory } from './event-memory.domain';
import { isSameEvent } from './event-memory.helpers';
import { listBusyTaskIds } from './run-list-background.helpers';
import type { RestoreMoment, RunToRestore, SavedRuns } from './run-restore.domain';
import type { SavedRun } from './saved-run.domain';

export function toRunsAsScheduled<Read extends SavedRuns>(
  read: Read,
  moment: RestoreMoment
): Omit<Read, 'runs'> & { runs: RunToRestore[] } {
  const eventMemory = toMemoryWithNewEnds(read, moment);
  const runs = read.runs.map(run => {
    const { block, runId } = run;
    const kept = eventMemory.blocks.find(other => other.runId === runId);
    const isBlockKept = kept !== undefined && block !== null && block !== undefined;
    const moved = isBlockKept ? { ...run, block: { ...block, endsAt: kept.endsAt } } : run;
    const [heldFrom = null] = listStartsSinceSave(run, { ...read, eventMemory }, moment);
    return { ...moved, heldFrom };
  });
  return { ...read, runs, eventMemory };
}

export function listBlockStartsAfter(
  after: number,
  { runs, background, eventMemory }: SavedRuns,
  { blockLists: lists, deviceTimeZone, now }: RestoreMoment
): number[] {
  if (lists === null) {
    return [];
  }

  const elsewhere = { runs, background };
  const busyTaskIds = listBusyTaskIds({ runs: [], background: [], elsewhere });
  const moment = { lists, deviceTimeZone, busyTaskIds, openedAt: now, now };
  return listBlockStarts(moment, { keptBlocks: eventMemory.blocks, after });
}

function listStartsSinceSave(
  { savedAt, nextBlock }: SavedRun,
  read: SavedRuns,
  moment: RestoreMoment
): number[] {
  if (moment.blockLists !== null) {
    return listBlockStartsAfter(savedAt, read, moment);
  }

  const expected = nextBlock ? [nextBlock.startsAt] : [];
  return expected.filter(startsAt => startsAt > savedAt);
}

function toMemoryWithNewEnds(
  { runs, eventMemory }: SavedRuns,
  { blockLists: lists, deviceTimeZone, now }: RestoreMoment
): EventMemory {
  if (lists === null) {
    return eventMemory;
  }

  const { events } = toCalendarSchedule({ lists, deviceTimeZone, now }, eventMemory.blocks);
  const blocks = eventMemory.blocks.map(kept => {
    const run = runs.find(({ runId }) => runId === kept.runId);
    const event = events.find(candidate => isSameEvent(kept, candidate));
    const isEndAhead = run !== undefined && event !== undefined && event.endsAt > run.savedAt;
    return isEndAhead ? { ...kept, endsAt: event.endsAt } : kept;
  });
  return { ...eventMemory, blocks };
}

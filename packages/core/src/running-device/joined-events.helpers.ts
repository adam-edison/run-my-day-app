import type { EventMemory } from '../routine-run/event-memory.domain';
import { isSameEvent } from '../routine-run/event-memory.helpers';
import type { SavedRun } from '../routine-run/saved-run.domain';
import type { DeviceRuns } from './running-device.domain';

export function toJoinedMemory(memory: EventMemory, other: EventMemory): EventMemory {
  const { blocks, toldEventIds } = memory;
  const added = other.blocks.filter(kept => !blocks.some(block => isSameEvent(block, kept)));
  const told = new Set([...toldEventIds, ...other.toldEventIds]);
  return { blocks: [...blocks, ...added], toldEventIds: [...told] };
}

export function isEventTaken(
  { runId, source, block }: SavedRun,
  { runs, eventMemory }: Pick<DeviceRuns, 'runs' | 'eventMemory'>
): boolean {
  const eventId = block?.eventId ?? null;

  if (eventId === null) {
    return false;
  }

  const event = { eventId, blockId: source.id };
  const going = runs.flatMap(run => {
    const goingEventId = run.block?.eventId ?? null;
    return goingEventId === null
      ? []
      : [{ runId: run.runId, eventId: goingEventId, blockId: run.source.id }];
  });
  const taken = [...eventMemory.blocks, ...going];
  return taken.some(kept => isSameEvent(kept, event) && kept.runId !== runId);
}

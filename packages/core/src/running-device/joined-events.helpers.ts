import type { EventMemory } from '../routine-run/event-memory.domain';
import { isSameEvent } from '../routine-run/event-memory.helpers';
import type { SavedRun } from '../routine-run/saved-run.domain';

export function toJoinedMemory(memory: EventMemory, other: EventMemory): EventMemory {
  const { blocks, toldEventIds } = memory;
  const added = other.blocks.filter(kept => !blocks.some(block => isSameEvent(block, kept)));
  const told = new Set([...toldEventIds, ...other.toldEventIds]);
  return { blocks: [...blocks, ...added], toldEventIds: [...told] };
}

export function isEventTaken({ runId, source, block }: SavedRun, memory: EventMemory): boolean {
  if (block === undefined || block === null) {
    return false;
  }

  const event = { eventId: block.eventId, blockId: source.id };
  return memory.blocks.some(kept => isSameEvent(kept, event) && kept.runId !== runId);
}

import type { BlockPlay } from '../block-run/block-plan.domain';
import type { BlockEvent } from '../block-run/block-schedule.domain';

export interface KeptBlock extends Omit<BlockEvent, 'startsAt'> {
  runId: string;
  state: 'going' | 'finished' | 'cutOff';
  hasRun: boolean;
  play: BlockPlay;
}

export interface EventMemory {
  blocks: KeptBlock[];
  toldEventIds: string[];
}

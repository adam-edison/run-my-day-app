import type { BlockLists, BlockPlan, BlockProgress } from '../block-run/block-plan.domain';

export interface RunBlock {
  eventId: string;
  endsAt: number;
  bufferMinutes: number;
  isRestart: boolean;
  plan: BlockPlan;
  progress: BlockProgress;
  opened: BlockProgress;
}

export interface NextBlock {
  name: string;
  startsAt: number;
}

export type PlayableLists = Omit<BlockLists, 'now'>;

export interface CalendarOutlook {
  nextBlock: NextBlock | null;
  endsAt: number | null;
  lists: PlayableLists | null;
}

export interface BlockContents {
  block: RunBlock | null;
  blockLists: PlayableLists | null;
}

import type { BlockEditorState } from '@run-my-day/core/block-editor';
import {
  type BlockOutlook,
  toBlockOutlook,
  toBlockOutlooks,
  toPlannedBlock,
} from '@run-my-day/core/block-screen';
import type { PlanViewMoment } from '@run-my-day/core/plan-view';
import { useMemo } from 'react';

const noOutlooks: ReadonlyMap<string, BlockOutlook> = new Map();

export function useBlockOutlooks(moment: PlanViewMoment | null): ReadonlyMap<string, BlockOutlook> {
  return useMemo(() => {
    const blockIds = moment?.blocks.map(({ id }) => id) ?? [];
    return moment === null ? noOutlooks : toBlockOutlooks(moment, blockIds);
  }, [moment]);
}

export function useEditedBlockOutlook(
  { id, savedName, state }: { id: string; savedName: string; state: BlockEditorState },
  moment: PlanViewMoment
): BlockOutlook {
  return useMemo(
    () => toBlockOutlook({ ...toPlannedBlock(savedName, state), id }, moment),
    [id, savedName, state, moment]
  );
}

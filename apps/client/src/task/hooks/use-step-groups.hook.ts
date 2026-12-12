import {
  changeGroupLoopCountDraft,
  dropStepDraft,
  groupStepDrafts,
  type MoveDirection,
  nudgeGroupDraft,
  nudgeStepDraft,
  renameGroupDraft,
  type StepListDraft,
  ungroupDraft,
} from '@run-my-day/core/task-editor';
import { useRef } from 'react';

export function useStepGroups(stepList: StepListDraft, onChange: (changed: StepListDraft) => void) {
  const addedGroupCount = useRef(0);

  return {
    moveStep(key: string, direction: MoveDirection): void {
      const moved = nudgeStepDraft(stepList, key, direction);
      onChange({ ...stepList, steps: moved });
    },
    dropStep(key: string, toRowIndex: number): void {
      const dropped = dropStepDraft(stepList, key, toRowIndex);
      onChange({ ...stepList, steps: dropped });
    },
    moveGroup(key: string, direction: MoveDirection): void {
      const moved = nudgeGroupDraft(stepList, key, direction);
      onChange(moved);
    },
    groupSteps(selectedKeys: string[]): void {
      addedGroupCount.current += 1;
      const key = `new-group-${addedGroupCount.current}`;
      const grouping = groupStepDrafts(stepList, selectedKeys, key);

      if (grouping.type === 'grouped') {
        onChange({ steps: grouping.steps, groups: grouping.groups });
      }
    },
    renameGroup(key: string, title: string): void {
      const groups = renameGroupDraft(stepList.groups, key, title);
      onChange({ ...stepList, groups });
    },
    changeGroupLoopCount(key: string, loopCount: number): void {
      const groups = changeGroupLoopCountDraft(stepList.groups, key, loopCount);
      onChange({ ...stepList, groups });
    },
    ungroup(key: string): void {
      const ungrouped = ungroupDraft(stepList, key);
      onChange(ungrouped);
    },
  };
}

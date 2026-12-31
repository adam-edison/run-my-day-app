import {
  changeGroupLoopCountDraft,
  deleteSelectedDrafts,
  groupStepDrafts,
  isMoveAllowed,
  moveDraftItem,
  renameGroupDraft,
  type StepGroupDrop,
  type StepPlace,
  type TaskEditorActor,
  toDropPlace,
  toGroupDropPlace,
  ungroupDrafts,
} from '@run-my-day/core/task-editor';

import { useAppClients } from '../../app.context';
import { changeDraft, readDraft } from '../task-draft.helpers';

export function useGroupActions(actor: TaskEditorActor, onDropRefused: () => void) {
  const { ids } = useAppClients();

  return {
    renameGroup(key: string, name: string): void {
      const draft = readDraft(actor);
      const renamed = renameGroupDraft(draft, key, name);
      changeDraft(actor, renamed, 'typed');
    },
    changeGroupLoopCount(key: string, loopCount: number): void {
      const draft = readDraft(actor);
      const changed = changeGroupLoopCountDraft(draft, key, loopCount);
      changeDraft(actor, changed, 'tapped');
    },
    moveItem(key: string, place: StepPlace): void {
      const draft = readDraft(actor);
      const moved = moveDraftItem(draft, key, place);
      changeDraft(actor, moved, 'tapped');
    },
    dropItem(key: string, rowKeys: string[], groupDrop: StepGroupDrop | null): boolean {
      const draft = readDraft(actor);
      const place =
        groupDrop === null
          ? toDropPlace(draft, key, rowKeys)
          : toGroupDropPlace(draft, key, groupDrop);

      if (!isMoveAllowed(draft, key, place)) {
        onDropRefused();
        return false;
      }

      const moved = moveDraftItem(draft, key, place);
      changeDraft(actor, moved, 'tapped');
      return true;
    },
    groupSelectedSteps(): void {
      const { selectedKeys } = actor.getSnapshot().context;
      const draft = readDraft(actor);
      const groupKey = ids.createId();
      const grouped = groupStepDrafts(draft, selectedKeys, groupKey);
      if (grouped !== draft) {
        actor.send({ type: 'draftReplaced', draft: grouped });
        actor.send({ type: 'noneSelected' });
      }
    },
    ungroupSelectedGroups(): void {
      const { selectedKeys } = actor.getSnapshot().context;
      const draft = readDraft(actor);
      const groupKeys = draft.groups.map(group => group.key);
      const keys = groupKeys.filter(key => selectedKeys.includes(key));
      const ungrouped = ungroupDrafts(draft, keys);
      actor.send({ type: 'draftReplaced', draft: ungrouped });
      actor.send({ type: 'noneSelected' });
    },
    ungroup(key: string): void {
      const draft = readDraft(actor);
      const ungrouped = ungroupDrafts(draft, [key]);
      changeDraft(actor, ungrouped, 'tapped');
    },
    deleteSelectedSteps(): void {
      const { selectedKeys } = actor.getSnapshot().context;
      const draft = readDraft(actor);
      const deleted = deleteSelectedDrafts(draft, selectedKeys);
      if (deleted === draft) {
        actor.send({ type: 'stepDeleteRefused' });
        return;
      }
      actor.send({ type: 'stepsDeleted', draft: deleted });
    },
  };
}

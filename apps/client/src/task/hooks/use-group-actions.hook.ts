import {
  addGroupDraft,
  changeGroupLoopCountDraft,
  deleteSelectedDrafts,
  groupStepDrafts,
  moveDraftItem,
  renameGroupDraft,
  type SaveTiming,
  type StepPlace,
  type TaskDraft,
  type TaskEditorActor,
  toDropPlace,
  ungroupDrafts,
} from '@run-my-day/core/task-editor';

import { useAppClients } from '../../app.context';

export function useGroupActions(actor: TaskEditorActor) {
  const { ids } = useAppClients();

  return {
    addGroup(): void {
      const groupKey = ids.createId();
      const stepKey = ids.createId();
      const draft = readDraft(actor);
      const added = addGroupDraft(draft, groupKey, stepKey);
      changeDraft(actor, added, 'tapped');
    },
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
    dropItem(key: string, rowKeys: string[]): void {
      const draft = readDraft(actor);
      const place = toDropPlace(draft, key, rowKeys);
      const moved = moveDraftItem(draft, key, place);
      changeDraft(actor, moved, 'tapped');
    },
    groupSelectedSteps(): void {
      const { selectedKeys } = actor.getSnapshot().context;
      const draft = readDraft(actor);
      const groupKey = ids.createId();
      const grouped = groupStepDrafts(draft, selectedKeys, groupKey);
      if (grouped !== draft) {
        actor.send({ type: 'pasted', draft: grouped });
      }
    },
    ungroupSelectedGroups(): void {
      const { selectedKeys } = actor.getSnapshot().context;
      const draft = readDraft(actor);
      const groupKeys = draft.groups.map(group => group.key);
      const keys = groupKeys.filter(key => selectedKeys.includes(key));
      const ungrouped = ungroupDrafts(draft, keys);
      actor.send({ type: 'pasted', draft: ungrouped });
    },
    deleteSelectedStepsAndGroups(): void {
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

function readDraft(actor: TaskEditorActor): TaskDraft {
  return actor.getSnapshot().context.draft;
}

function changeDraft(actor: TaskEditorActor, draft: TaskDraft, timing: SaveTiming): void {
  if (actor.getSnapshot().matches({ open: { steps: 'editing' } })) {
    actor.send({ type: 'stepsChanged', draft, timing });
  }
}

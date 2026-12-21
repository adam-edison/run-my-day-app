import {
  changeStepEstimateDraft,
  changeStepLoopCountDraft,
  changeStepWaitForDoneDraft,
  insertStepAt,
  pasteItems,
  renameStepDraft,
  type SaveTiming,
  type StepDraft,
  type StepMode,
  type StepPastePosition,
  type StepPlace,
  type TaskDraft,
  type TaskEditorActor,
  toAllKeys,
  toCopiedItems,
  toStepItems,
} from '@run-my-day/core/task-editor';
import { useSyncExternalStore } from 'react';

import { useAppClients } from '../../app.context';
import { useGroupActions } from './use-group-actions.hook';

export function useStepActions(actor: TaskEditorActor) {
  const { copiedSteps: copiedStepsStore, ids } = useAppClients();
  const copiedItems = useSyncExternalStore(copiedStepsStore.subscribe, copiedStepsStore.getItems);
  const groupActions = useGroupActions(actor);

  return {
    ...groupActions,
    copiedItems,
    addStep(): void {
      const draft = readDraft(actor);
      const items = toStepItems(draft);
      const key = ids.createId();
      const added = insertStepAt(draft, key, { groupKey: null, index: items.length });
      changeSteps(actor, added.steps, 'tapped');
    },
    insertStep(place: StepPlace): void {
      const draft = readDraft(actor);
      const key = ids.createId();
      const inserted = insertStepAt(draft, key, place);
      actor.send({ type: 'stepInserted', draft: inserted });
    },
    renameStep(key: string, value: string): void {
      const steps = readSteps(actor);
      const renamed = renameStepDraft(steps, key, value);
      changeSteps(actor, renamed, 'typed');
    },
    changeStepEstimate(key: string, estimateSeconds: number): void {
      const steps = readSteps(actor);
      const changed = changeStepEstimateDraft(steps, key, estimateSeconds);
      changeSteps(actor, changed, 'tapped');
    },
    changeStepLoopCount(key: string, loopCount: number): void {
      const steps = readSteps(actor);
      const changed = changeStepLoopCountDraft(steps, key, loopCount);
      changeSteps(actor, changed, 'tapped');
    },
    changeStepWaitForDone(key: string, waitForDone: boolean): void {
      const steps = readSteps(actor);
      const changed = changeStepWaitForDoneDraft(steps, key, waitForDone);
      changeSteps(actor, changed, 'tapped');
    },
    startDrag(): void {
      actor.send({ type: 'dragStarted' });
    },
    endDrag(key: string, rowKeys: string[]): void {
      actor.send({ type: 'dragEnded' });
      groupActions.dropItem(key, rowKeys);
    },
    startSelecting(): void {
      actor.send({ type: 'selectStarted' });
    },
    stopSelecting(): void {
      actor.send({ type: 'selectEnded' });
    },
    startInserting(): void {
      actor.send({ type: 'insertStarted' });
    },
    stopInserting(): void {
      actor.send({ type: 'insertEnded' });
    },
    toggleStep(key: string): void {
      actor.send({ type: 'stepToggled', key });
    },
    selectAll(): void {
      const draft = readDraft(actor);
      const keys = toAllKeys(draft);
      actor.send({ type: 'allSelected', keys });
    },
    selectNone(): void {
      actor.send({ type: 'noneSelected' });
    },
    copySteps(): void {
      const { selectedKeys } = actor.getSnapshot().context;
      const draft = readDraft(actor);
      const items = toCopiedItems(draft, selectedKeys);
      actor.send({ type: 'copied', items });
    },
    pasteSteps(position: StepPastePosition): void {
      const draft = readDraft(actor);
      const pasted = pasteItems(draft, { position, copiedItems, toKey: () => ids.createId() });
      actor.send({ type: 'pasted', draft: pasted });
    },
    markStepDone(key: string, timeSpentSeconds: number | null): void {
      actor.send({ type: 'stepDoneConfirmed', stepId: key, timeSpentSeconds });
    },
    deleteSelectedSteps(): void {
      groupActions.deleteSelectedStepsAndGroups();
    },
  };
}

function readDraft(actor: TaskEditorActor): TaskDraft {
  return actor.getSnapshot().context.draft;
}

function readSteps(actor: TaskEditorActor): StepDraft[] {
  return actor.getSnapshot().context.draft.steps;
}

function changeSteps(actor: TaskEditorActor, steps: StepDraft[], timing: SaveTiming): void {
  if (isInMode(actor, 'editing')) {
    const draft = { ...actor.getSnapshot().context.draft, steps };
    actor.send({ type: 'stepsChanged', draft, timing });
  }
}

function isInMode(actor: TaskEditorActor, mode: StepMode): boolean {
  const snapshot = actor.getSnapshot();
  return snapshot.matches({ open: { steps: mode } });
}

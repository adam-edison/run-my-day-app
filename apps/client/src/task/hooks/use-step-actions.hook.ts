import {
  addStepDraft,
  changeStepEstimateDraft,
  changeStepLoopCountDraft,
  changeStepWaitForDoneDraft,
  insertStepDraft,
  pasteStepDrafts,
  renameStepDraft,
  type SaveTiming,
  type StepDraft,
  type StepMode,
  type StepPastePosition,
  type TaskEditorActor,
  toSelectedStepDrafts,
} from '@run-my-day/core/task-editor';
import { useSyncExternalStore } from 'react';

import { useAppClients } from '../../app.context';
import { useGroupActions } from './use-group-actions.hook';

export function useStepActions(actor: TaskEditorActor) {
  const { copiedSteps: copiedStepsStore, ids } = useAppClients();
  const copiedSteps = useSyncExternalStore(copiedStepsStore.subscribe, copiedStepsStore.getSteps);
  const groupActions = useGroupActions(actor);

  return {
    ...groupActions,
    copiedStepCount: copiedSteps.length,
    addStep(): void {
      const steps = readSteps(actor);
      const key = ids.createId();
      const added = addStepDraft(steps, key);
      changeSteps(actor, added, 'tapped');
    },
    insertStep(index: number): void {
      const steps = readSteps(actor);
      const key = ids.createId();
      const inserted = insertStepDraft(steps, key, index);
      const draft = { ...actor.getSnapshot().context.draft, steps: inserted };
      actor.send({ type: 'stepInserted', draft });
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
    moveStep(key: string, toIndex: number): void {
      groupActions.moveStepInGroups(key, toIndex);
    },
    startDrag(): void {
      actor.send({ type: 'dragStarted' });
    },
    endDrag(key: string, toIndex: number): void {
      actor.send({ type: 'dragEnded' });
      groupActions.moveStepInGroups(key, toIndex);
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
      const steps = readSteps(actor);
      const keys = steps.map(step => step.key);
      actor.send({ type: 'allSelected', keys });
    },
    selectNone(): void {
      actor.send({ type: 'noneSelected' });
    },
    copySteps(): void {
      const { selectedKeys } = actor.getSnapshot().context;
      const steps = readSteps(actor);
      const selected = toSelectedStepDrafts(steps, selectedKeys);
      actor.send({ type: 'copied', steps: selected });
    },
    pasteSteps(position: StepPastePosition): void {
      const steps = readSteps(actor);
      const pasted = pasteStepDrafts(steps, {
        position,
        copiedSteps,
        toKey: () => ids.createId(),
      });
      const draft = { ...actor.getSnapshot().context.draft, steps: pasted };
      actor.send({ type: 'pasted', draft });
    },
    markStepDone(key: string, timeSpentSeconds: number | null): void {
      actor.send({ type: 'stepDoneConfirmed', stepId: key, timeSpentSeconds });
    },
    deleteSelectedSteps(): void {
      groupActions.deleteSelectedStepsAndGroups();
    },
  };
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

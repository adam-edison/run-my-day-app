import {
  addStepDraft,
  changeStepEstimateDraft,
  deleteStepDrafts,
  moveStepDraft,
  pasteStepDrafts,
  renameStepDraft,
  type StepDeletion,
  type StepDraft,
  type StepMode,
  type StepPastePosition,
  type TaskEditorActor,
  toSelectedStepDrafts,
} from '@run-my-day/core/task-editor';
import { useRef, useSyncExternalStore } from 'react';

import { useAppClients } from '../../app.context';
import type { StepActionsInput } from '../task.domain';

export function useStepActions({ steps, setSteps, actor }: StepActionsInput) {
  const addedStepCount = useRef(0);
  const { copiedSteps: copiedStepsStore } = useAppClients();
  const copiedSteps = useSyncExternalStore(copiedStepsStore.subscribe, copiedStepsStore.getSteps);

  return {
    copiedStepCount: copiedSteps.length,
    addStep(): void {
      addedStepCount.current += 1;
      const added = addStepDraft(steps, `new-${addedStepCount.current}`);
      applyEdit(actor, setSteps, added);
    },
    renameStep(key: string, value: string): void {
      const renamed = renameStepDraft(steps, key, value);
      applyEdit(actor, setSteps, renamed);
    },
    changeStepEstimate(key: string, estimateSeconds: number): void {
      const changed = changeStepEstimateDraft(steps, key, estimateSeconds);
      applyEdit(actor, setSteps, changed);
    },
    moveStep(key: string, toIndex: number): void {
      const moved = moveStepDraft(steps, key, toIndex);
      applyEdit(actor, setSteps, moved);
    },
    startDrag(): void {
      actor.send({ type: 'dragStarted' });
    },
    endDrag(key: string, toIndex: number): void {
      actor.send({ type: 'dragEnded' });
      const moved = moveStepDraft(steps, key, toIndex);
      applyEdit(actor, setSteps, moved);
    },
    startSelecting(): void {
      actor.send({ type: 'selectStarted' });
    },
    stopSelecting(): void {
      actor.send({ type: 'selectEnded' });
    },
    toggleStep(key: string): void {
      actor.send({ type: 'stepToggled', key });
    },
    selectAll(): void {
      const keys = steps.map(step => step.key);
      actor.send({ type: 'allSelected', keys });
    },
    selectNone(): void {
      actor.send({ type: 'noneSelected' });
    },
    copySteps(): void {
      const { selectedKeys } = actor.getSnapshot().context;
      const selected = toSelectedStepDrafts(steps, selectedKeys);
      actor.send({ type: 'copied', steps: selected });
    },
    pasteSteps(position: StepPastePosition): void {
      if (isInMode(actor, 'selecting')) {
        const firstKeyNumber = addedStepCount.current + 1;
        addedStepCount.current += copiedSteps.length;
        const pasted = pasteStepDrafts(steps, {
          position,
          copiedSteps,
          toKey: index => `new-${firstKeyNumber + index}`,
        });
        setSteps(pasted);
        actor.send({ type: 'pasted' });
      }
    },
    requestStepsDelete(): void {
      actor.send({ type: 'stepsDeleteRequested' });
    },
    cancelStepsDelete(): void {
      actor.send({ type: 'stepsDeleteCanceled' });
    },
    confirmStepsDelete(): void {
      if (isInMode(actor, 'confirmingStepDelete')) {
        const { selectedKeys } = actor.getSnapshot().context;
        const deletion = deleteStepDrafts(steps, selectedKeys);
        applyDeletion(actor, setSteps, deletion);
      }
    },
  };
}

function isInMode(actor: TaskEditorActor, mode: StepMode): boolean {
  const snapshot = actor.getSnapshot();
  return snapshot.matches({ ready: mode });
}

function applyEdit(
  actor: TaskEditorActor,
  setSteps: (steps: StepDraft[]) => void,
  edited: StepDraft[]
): void {
  if (isInMode(actor, 'editing')) {
    setSteps(edited);
    actor.send({ type: 'stepsChanged' });
  }
}

function applyDeletion(
  actor: TaskEditorActor,
  setSteps: (steps: StepDraft[]) => void,
  deletion: StepDeletion
): void {
  if (deletion.type === 'deleted') {
    setSteps(deletion.steps);
    actor.send({ type: 'stepsDeleted' });
  } else {
    actor.send({ type: 'stepDeleteRefused' });
  }
}

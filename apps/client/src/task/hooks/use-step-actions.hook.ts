import {
  addStepDraft,
  changeStepEstimateDraft,
  deleteStepDrafts,
  moveStepDraft,
  pasteStepDrafts,
  renameStepDraft,
  type SaveTiming,
  type StepDraft,
  type StepMode,
  type StepPastePosition,
  type TaskEditorActor,
  toSelectedStepDrafts,
} from '@run-my-day/core/task-editor';
import { useRef, useSyncExternalStore } from 'react';

import { useAppClients } from '../../app.context';

export function useStepActions(actor: TaskEditorActor) {
  const addedStepCount = useRef(0);
  const { copiedSteps: copiedStepsStore } = useAppClients();
  const copiedSteps = useSyncExternalStore(copiedStepsStore.subscribe, copiedStepsStore.getSteps);

  return {
    copiedStepCount: copiedSteps.length,
    addStep(): void {
      addedStepCount.current += 1;
      const steps = readSteps(actor);
      const added = addStepDraft(steps, `new-${addedStepCount.current}`);
      changeSteps(actor, added, 'tapped');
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
    moveStep(key: string, toIndex: number): void {
      const steps = readSteps(actor);
      const moved = moveStepDraft(steps, key, toIndex);
      changeSteps(actor, moved, 'tapped');
    },
    startDrag(): void {
      actor.send({ type: 'dragStarted' });
    },
    endDrag(key: string, toIndex: number): void {
      actor.send({ type: 'dragEnded' });
      const steps = readSteps(actor);
      const moved = moveStepDraft(steps, key, toIndex);
      changeSteps(actor, moved, 'tapped');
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
      const firstKeyNumber = addedStepCount.current + 1;
      addedStepCount.current += copiedSteps.length;
      const steps = readSteps(actor);
      const pasted = pasteStepDrafts(steps, {
        position,
        copiedSteps,
        toKey: index => `new-${firstKeyNumber + index}`,
      });
      const draft = { ...actor.getSnapshot().context.draft, steps: pasted };
      actor.send({ type: 'pasted', draft });
    },
    deleteSelectedSteps(): void {
      const { selectedKeys } = actor.getSnapshot().context;
      const steps = readSteps(actor);
      const deletion = deleteStepDrafts(steps, selectedKeys);

      if (deletion.type === 'refused') {
        actor.send({ type: 'stepDeleteRefused' });
        return;
      }

      const draft = { ...actor.getSnapshot().context.draft, steps: deletion.steps };
      actor.send({ type: 'stepsDeleted', draft });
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

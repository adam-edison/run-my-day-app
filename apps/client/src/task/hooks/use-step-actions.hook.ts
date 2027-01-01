import type { StepMusic } from '@run-my-day/core/run-music';
import { toStartSounds } from '@run-my-day/core/task';
import {
  addStepItem,
  changeStepAnnouncesStartDraft,
  changeStepEstimateDraft,
  changeStepLoopCountDraft,
  changeStepMusicDraft,
  changeStepRunsInBackgroundDraft,
  changeStepStartSoundsDraft,
  changeStepWaitForDoneDraft,
  pasteItems,
  renameStepDraft,
  type SaveTiming,
  type StepDraft,
  splitStepDraft,
  type StepGroupDrop,
  type StepPart,
  type StepPastePosition,
  type StepPlace,
  type StepSplitError,
  type TaskEditorActor,
  toAllKeys,
  toCopiedItems,
  toStepAddErrors,
  toStepSplitErrors,
} from '@run-my-day/core/task-editor';
import { useSyncExternalStore } from 'react';

import { useAppClients } from '../../app.context';
import type { StartSoundsChange } from '../step.domain';
import type { NewStep, StepAddResult } from '../step-adder.domain';
import { changeDraft, readDraft } from '../task-draft.helpers';
import { useGroupActions } from './use-group-actions.hook';

export function useStepActions(
  actor: TaskEditorActor,
  onDropRefused: () => void,
  onSplit: (count: number) => void
) {
  const { copiedSteps: copiedStepsStore, ids } = useAppClients();
  const copiedItems = useSyncExternalStore(copiedStepsStore.subscribe, copiedStepsStore.getItems);
  const groupActions = useGroupActions(actor, onDropRefused);

  return {
    ...groupActions,
    copiedItems,
    addStep({ kind, title, ...values }: NewStep, place: StepPlace | null): StepAddResult {
      const draft = readDraft(actor);
      const key = ids.createId();
      const name = title.trim();
      const item =
        kind === 'group'
          ? { type: kind, key, name, loopCount: values.loopCount }
          : { type: kind, key, title: name, ...values };
      const added = addStepItem(draft, item, place);
      const [message] = toStepAddErrors(added);

      if (message !== undefined) {
        return { type: 'refused', message };
      }

      changeDraft(actor, added, 'tapped');
      return { type: 'added', key };
    },
    splitStep(key: string, parts: StepPart[]): StepSplitError[] {
      const draft = readDraft(actor);
      const split = { key, parts, toKey: () => ids.createId() };
      const errors = toStepSplitErrors(draft, split);

      if (errors.length === 0) {
        const splitDraft = splitStepDraft(draft, split);
        changeDraft(actor, splitDraft, 'tapped');
        onSplit(parts.length);
      }

      return errors;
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
    changeStepAnnouncesStart(key: string, announcesStart: boolean): void {
      const steps = readSteps(actor);
      const changed = changeStepAnnouncesStartDraft(steps, key, announcesStart);
      changeSteps(actor, changed, 'tapped');
    },
    changeStepStartSounds(key: string, change: StartSoundsChange): void {
      const steps = readSteps(actor);
      const step = steps.find(draft => draft.key === key);

      if (step === undefined) {
        return;
      }

      const startSounds = toStartSounds({ id: key, startSounds: step.startSounds });
      const changedSounds = change(startSounds);
      const changed = changeStepStartSoundsDraft(steps, key, changedSounds);
      changeSteps(actor, changed, 'tapped');
    },
    changeStepMusic(key: string, music: StepMusic): void {
      const steps = readSteps(actor);
      const changed = changeStepMusicDraft(steps, key, music);
      changeSteps(actor, changed, 'tapped');
    },
    changeStepRunsInBackground(key: string, runsInBackground: boolean): void {
      const steps = readSteps(actor);
      const changed = changeStepRunsInBackgroundDraft(steps, key, runsInBackground);
      changeSteps(actor, changed, 'tapped');
    },
    startDrag(): void {
      actor.send({ type: 'dragStarted' });
    },
    stopDrag(): void {
      actor.send({ type: 'dragEnded' });
    },
    endDrag(key: string, rowKeys: string[], groupDrop: StepGroupDrop | null): boolean {
      actor.send({ type: 'dragEnded' });
      return groupActions.dropItem(key, rowKeys, groupDrop);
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
      actor.send({ type: 'draftReplaced', draft: pasted });
    },
    markStepDone(key: string, timeSpentSeconds: number | null): void {
      actor.send({ type: 'stepDoneConfirmed', stepId: key, timeSpentSeconds });
    },
    setStepReady(key: string): void {
      actor.send({ type: 'stepReadyChosen', stepId: key });
    },
  };
}

function readSteps(actor: TaskEditorActor): StepDraft[] {
  return actor.getSnapshot().context.draft.steps;
}

function changeSteps(actor: TaskEditorActor, steps: StepDraft[], timing: SaveTiming): void {
  const draft = { ...readDraft(actor), steps };
  changeDraft(actor, draft, timing);
}

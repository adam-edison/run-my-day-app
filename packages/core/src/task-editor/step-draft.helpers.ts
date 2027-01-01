import type { StepMusic } from '../run-music/music-setting.domain';
import type { StartSound } from '../task/start-sound.domain';
import { hasProgress, toStepProgress } from '../task/step-loops.helpers';
import type { IdentifiedStepRequest } from '../task/step-changes.domain';
import type { StepGroupRequest } from '../task/step-request.domain';
import type { EstimatedStepGroup } from '../task/task-edit.domain';
import type { Step, StepGroup } from '../task/task.domain';
import type { StepDraft, StepGroupDraft } from './step-draft.domain';

export function toEstimatedGroups(groups: StepGroupDraft[]): EstimatedStepGroup[] {
  return groups.map(({ key, loopCount, parentGroupId }) => ({ id: key, loopCount, parentGroupId }));
}

export function toStepDrafts(steps: Step[]): StepDraft[] {
  return steps.map(({ id, ...fields }) => ({ key: id, ...fields }));
}

export function renameStepDraft(steps: StepDraft[], key: string, title: string): StepDraft[] {
  const singleLineTitle = title.replace(/\s*[\r\n]+\s*/g, ' ');
  return steps.map(step => (step.key === key ? { ...step, title: singleLineTitle } : step));
}

export function changeStepEstimateDraft(
  steps: StepDraft[],
  key: string,
  estimateSeconds: number
): StepDraft[] {
  return steps.map(step => (step.key === key ? { ...step, estimateSeconds } : step));
}

export function changeStepLoopCountDraft(
  steps: StepDraft[],
  key: string,
  loopCount: number
): StepDraft[] {
  return steps.map(step => (step.key === key ? { ...step, loopCount } : step));
}

export function changeStepWaitForDoneDraft(
  steps: StepDraft[],
  key: string,
  waitForDone: boolean
): StepDraft[] {
  return steps.map(step => (step.key === key ? { ...step, waitForDone } : step));
}

export function changeStepAnnouncesStartDraft(
  steps: StepDraft[],
  key: string,
  announcesStart: boolean
): StepDraft[] {
  return steps.map(step => (step.key === key ? { ...step, announcesStart } : step));
}

export function changeStepMusicDraft(
  steps: StepDraft[],
  key: string,
  music: StepMusic
): StepDraft[] {
  return steps.map(step => (step.key === key ? { ...step, music } : step));
}

export function changeStepRunsInBackgroundDraft(
  steps: StepDraft[],
  key: string,
  runsInBackground: boolean
): StepDraft[] {
  return steps.map(step => (step.key === key ? { ...step, runsInBackground } : step));
}

export function changeStepStartSoundsDraft(
  steps: StepDraft[],
  key: string,
  startSounds: StartSound[]
): StepDraft[] {
  return steps.map(step => (step.key === key ? { ...step, startSounds } : step));
}

export function toStepRequests(steps: StepDraft[]): IdentifiedStepRequest[] {
  return steps.map(step => {
    const { key, title, estimateSeconds, loopCount, groupId } = step;
    const { waitForDone, runsInBackground, announcesStart, startSounds, music } = step;
    const flags = { waitForDone, runsInBackground, announcesStart, startSounds, music };
    const progress = hasProgress(step) ? { progress: toStepProgress(step) } : {};
    return { id: key, title, estimateSeconds, loopCount, ...flags, groupId, ...progress };
  });
}

export function toGroupDrafts(groups: StepGroup[]): StepGroupDraft[] {
  return groups.map(({ id, ...fields }) => ({ key: id, ...fields }));
}

export function toGroupRequests(groups: StepGroupDraft[]): StepGroupRequest[] {
  return groups.map(({ key, ...fields }) => ({ id: key, ...fields }));
}

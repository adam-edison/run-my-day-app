import { isSameValue } from '../change/item-changes.helpers';
import { isSameMusicSetting } from '../run-music/music-setting.helpers';
import { isAnnouncementOn } from './announcement-setting.helpers';
import { toStartSounds } from './start-sound.helpers';
import { defaultStepRunsInBackground } from './step-limits.domain';
import type { StepEdit } from './task-edit.domain';
import type { Step } from './task.domain';

export function isDoneStepChanged(savedSteps: Step[], stepEdits: StepEdit[]): boolean {
  const doneSteps = savedSteps.filter(step => step.status === 'done');
  return doneSteps.some(doneStep => {
    const requested = stepEdits.find(stepEdit => stepEdit.id === doneStep.id);
    const isSame =
      requested === undefined ||
      (requested.title === doneStep.title &&
        requested.estimateSeconds === doneStep.estimateSeconds &&
        requested.loopCount === doneStep.loopCount &&
        requested.waitForDone === doneStep.waitForDone &&
        (requested.runsInBackground ?? defaultStepRunsInBackground) ===
          (doneStep.runsInBackground ?? defaultStepRunsInBackground) &&
        hasSameSounds(doneStep, requested));
    return !isSame;
  });
}

function hasSameSounds(doneStep: Step, { startSounds, announcesStart, music }: StepEdit): boolean {
  const requested = toStartSounds({ id: doneStep.id, startSounds });
  const saved = toStartSounds(doneStep);
  return (
    isAnnouncementOn(announcesStart) === isAnnouncementOn(doneStep.announcesStart) &&
    isSameMusicSetting(music, doneStep.music) &&
    isSameValue(saved, requested)
  );
}

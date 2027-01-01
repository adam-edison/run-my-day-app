import type { StepDraft } from '../../../src/task-editor/step-draft.domain';

export const cleaner: StepDraft = {
  key: 'cleaner',
  title: 'Run the cleaner',
  estimateSeconds: 900,
  loopCount: 1,
  waitForDone: false,
  groupId: null,
  status: 'ready',
  timeSpentSeconds: null,
  finishedRounds: 0,
  finishedLoops: 0,
};

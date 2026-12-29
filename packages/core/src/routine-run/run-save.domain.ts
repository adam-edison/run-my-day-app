import type { InterruptStepRequest, SetStepReadyRequest } from '../task/task-change.domain';
import type { MarkStepDoneRequest } from '../task/task-request.domain';

export interface DoneStepSave {
  type?: 'markStepDone';
  request: MarkStepDoneRequest;
  stepTitle: string;
}

export type StepSave =
  | DoneStepSave
  | { type: 'interruptStep'; request: InterruptStepRequest; stepTitle: string }
  | { type: 'setStepReady'; request: SetStepReadyRequest; stepTitle: string };

export type SaveNoteReason = 'deleted' | 'taskEnded' | 'refused' | 'unconfirmed';

export interface SaveNote {
  stepTitle: string;
  reason: SaveNoteReason;
}

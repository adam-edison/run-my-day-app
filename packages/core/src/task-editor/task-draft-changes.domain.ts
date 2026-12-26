import type { StepChanges } from '../task/step-changes.domain';
import type { TaskDraft } from './task-editor.domain';

export type TaskDraftFields = Omit<TaskDraft, 'groups' | 'steps'>;

export interface TaskDraftChange {
  fields: Partial<TaskDraftFields>;
  stepChanges: StepChanges;
}

import type { TagChanges } from '../label/label.domain';
import type { StepChanges } from '../task/step-changes.domain';
import type { TaskDraft } from './task-editor.domain';

export type TaskDraftFields = Omit<TaskDraft, 'groups' | 'steps' | 'tagIds'>;

export interface TaskDraftChange {
  fields: Partial<TaskDraftFields>;
  tagChanges: TagChanges;
  stepChanges: StepChanges;
}

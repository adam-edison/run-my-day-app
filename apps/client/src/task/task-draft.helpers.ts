import type { TaskDraft, TaskEditorActor } from '@run-my-day/core/task-editor';

export function readDraft(actor: TaskEditorActor): TaskDraft {
  return actor.getSnapshot().context.draft;
}

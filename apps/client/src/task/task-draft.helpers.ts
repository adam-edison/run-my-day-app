import type { SaveTiming, TaskDraft, TaskEditorActor } from '@run-my-day/core/task-editor';

export function readDraft(actor: TaskEditorActor): TaskDraft {
  return actor.getSnapshot().context.draft;
}

export function changeDraft(actor: TaskEditorActor, draft: TaskDraft, timing: SaveTiming): void {
  if (actor.getSnapshot().matches({ open: { steps: 'editing' } })) {
    actor.send({ type: 'stepsChanged', draft, timing });
  }
}

import { toDraftChange, toTaskDraft } from '../../../src/task-editor/task-draft-changes.helpers';
import type { TaskDraft } from '../../../src/task-editor/task-editor.domain';
import type { Task } from '../../../src/task/task';
import { saveOnServer } from '../sync/two-device-task';

export function saveEdit(task: Task, edit: (draft: TaskDraft) => TaskDraft): Task {
  const draft = toTaskDraft(task);
  const edited = edit(draft);
  const { stepChanges } = toDraftChange(draft, edited);
  const sent = JSON.parse(JSON.stringify({ stepChanges }));
  return saveOnServer(task, sent);
}

import type { ActorRefFrom, SnapshotFrom } from 'xstate';

import type { TaskIdRequest } from '../task/task-request.domain';
import type { TaskEditorEvent } from './task-editor.domain';
import type { TaskEditorApiInterface } from './task-editor-api.domain';
import type { createTaskEditorMachine } from './task-editor.machine';

export type TaskEditorActor = ActorRefFrom<ReturnType<typeof createTaskEditorMachine>>;

export type TaskEditorSnapshot = SnapshotFrom<ReturnType<typeof createTaskEditorMachine>>;

export type AttemptTaskEditorRequest<Request extends TaskIdRequest> = (
  api: TaskEditorApiInterface,
  request: Request,
  signal: AbortSignal
) => Promise<TaskEditorEvent>;

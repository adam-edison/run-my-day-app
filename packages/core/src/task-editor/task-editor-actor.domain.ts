import type { ActorRefFrom, SnapshotFrom } from 'xstate';

import type { createTaskEditorMachine } from './task-editor.machine';

export type TaskEditorActor = ActorRefFrom<ReturnType<typeof createTaskEditorMachine>>;

export type TaskEditorSnapshot = SnapshotFrom<ReturnType<typeof createTaskEditorMachine>>;

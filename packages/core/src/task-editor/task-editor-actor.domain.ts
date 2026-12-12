import type { ActorRefFrom } from 'xstate';

import type { createTaskEditorMachine } from './task-editor.machine';

export type TaskEditorActor = ActorRefFrom<ReturnType<typeof createTaskEditorMachine>>;

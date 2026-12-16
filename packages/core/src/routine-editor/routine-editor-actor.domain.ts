import type { ActorRefFrom, SnapshotFrom } from 'xstate';

import type { createRoutineEditorMachine } from './routine-editor.machine';

export type RoutineEditorActor = ActorRefFrom<ReturnType<typeof createRoutineEditorMachine>>;

export type RoutineEditorSnapshot = SnapshotFrom<ReturnType<typeof createRoutineEditorMachine>>;

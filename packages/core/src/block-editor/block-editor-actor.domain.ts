import type { SnapshotFrom } from 'xstate';

import type { createBlockEditorMachine } from './block-editor.machine';

export type BlockEditorSnapshot = SnapshotFrom<ReturnType<typeof createBlockEditorMachine>>;

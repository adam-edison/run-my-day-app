import type { SnapshotFrom } from 'xstate';

import type { createPlaylistEditorMachine } from './playlist-editor.machine';

export type PlaylistEditorSnapshot = SnapshotFrom<ReturnType<typeof createPlaylistEditorMachine>>;

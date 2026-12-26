import type { SnapshotFrom } from 'xstate';

import type { createTaskCommentListMachine } from './task-comment-list.machine';

export type TaskCommentListSnapshot = SnapshotFrom<ReturnType<typeof createTaskCommentListMachine>>;

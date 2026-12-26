import { type Mock, onTestFinished, vi } from 'vitest';
import { createActor, waitFor } from 'xstate';

import type { TaskComment } from '../../../src/task-comment/task-comment.domain';
import {
  createTaskCommentListMachine,
  type TaskCommentApiInterface,
} from '../../../src/task-comment-list/task-comment-list';

export async function startCommentList(
  comments: TaskComment[],
  methods: Partial<Record<keyof TaskCommentApiInterface, Mock>> = {}
) {
  const commentApi = {
    listComments: vi.fn().mockResolvedValue({ type: 'loaded', comments }),
    addComment: vi.fn(),
    editComment: vi.fn(),
    deleteComment: vi.fn().mockResolvedValue({ type: 'deleted' }),
    ...methods,
  };
  const machine = createTaskCommentListMachine(commentApi, {
    taskId: '5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11',
    editEventId: '9a8b7c6d-5e4f-4a3b-8c2d-1e0f9a8b7c6d',
  });
  const actor = createActor(machine);
  actor.start();
  onTestFinished(() => {
    actor.stop();
  });
  await waitFor(actor, snapshot => snapshot.matches('open'));
  return { actor, commentApi };
}

import { fromCallback } from 'xstate';

import {
  commentTextSchema,
  type TaskCommentIdRequest,
  type TaskCommentsRequest,
} from '../task-comment/task-comment.domain';
import type {
  AttemptTaskCommentRequest,
  SaveCommentRequest,
  TaskCommentApiInterface,
  TaskCommentListEvent,
} from './task-comment-list.domain';

export function createTaskCommentRequest<Request extends TaskCommentsRequest>(
  commentApi: TaskCommentApiInterface,
  attempt: AttemptTaskCommentRequest<Request>
) {
  return fromCallback<TaskCommentListEvent, Request>(({ input, sendBack }) => {
    const controller = new AbortController();
    const answer = attempt(commentApi, input, controller.signal);
    void answer.then(sendBack);

    return () => controller.abort();
  });
}

export async function attemptCommentsLoad(
  commentApi: TaskCommentApiInterface,
  request: TaskCommentsRequest,
  signal: AbortSignal
): Promise<TaskCommentListEvent> {
  try {
    const result = await commentApi.listComments(request, signal);
    return result.type === 'loaded'
      ? { type: 'loaded', comments: result.comments }
      : { type: 'loadRefused', rejection: result.rejection };
  } catch {
    return { type: 'loadFailed' };
  }
}

export async function attemptCommentSave(
  commentApi: TaskCommentApiInterface,
  { taskId, editEventId, draft }: SaveCommentRequest,
  signal: AbortSignal
): Promise<TaskCommentListEvent> {
  const { key, commentId } = draft;
  const text = commentTextSchema.parse(draft.text);
  const change = { taskId, editEventId, text };

  try {
    const result =
      commentId === null
        ? await commentApi.addComment({ ...change, operationId: key }, signal)
        : await commentApi.editComment({ ...change, id: commentId }, signal);
    return result.type === 'rejected'
      ? { type: 'saveRefused', rejection: result.rejection }
      : { type: 'saved', comment: result.comment };
  } catch {
    return { type: 'saveUnconfirmed' };
  }
}

export async function attemptCommentDelete(
  commentApi: TaskCommentApiInterface,
  request: TaskCommentIdRequest,
  signal: AbortSignal
): Promise<TaskCommentListEvent> {
  try {
    const result = await commentApi.deleteComment(request, signal);
    const isGone = result.type === 'deleted' || result.rejection === 'notFound';
    return isGone ? { type: 'deleted' } : { type: 'deleteRefused', rejection: result.rejection };
  } catch {
    return { type: 'deleteUnconfirmed' };
  }
}

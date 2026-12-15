import { fromCallback } from 'xstate';

import type {
  AddTaskCommentRequest,
  EditTaskCommentRequest,
  TaskCommentIdRequest,
  TaskCommentsRequest,
} from '../task-comment/task-comment.domain';
import type {
  AttemptTaskCommentRequest,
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

export async function attemptCommentAdd(
  commentApi: TaskCommentApiInterface,
  request: AddTaskCommentRequest,
  signal: AbortSignal
): Promise<TaskCommentListEvent> {
  try {
    const result = await commentApi.addComment(request, signal);
    return result.type === 'added'
      ? { type: 'added', comment: result.comment }
      : { type: 'addRefused', rejection: result.rejection };
  } catch {
    return { type: 'addUnconfirmed' };
  }
}

export async function attemptCommentEdit(
  commentApi: TaskCommentApiInterface,
  request: EditTaskCommentRequest,
  signal: AbortSignal
): Promise<TaskCommentListEvent> {
  try {
    const result = await commentApi.editComment(request, signal);
    return result.type === 'edited'
      ? { type: 'edited', comment: result.comment }
      : { type: 'editRefused', rejection: result.rejection };
  } catch {
    return { type: 'editUnconfirmed' };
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

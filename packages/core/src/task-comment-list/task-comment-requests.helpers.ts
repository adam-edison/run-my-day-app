import { fromCallback } from 'xstate';

import type {
  AddTaskCommentRequest,
  TaskCommentIdRequest,
  TaskCommentsRequest,
  UpdateTaskCommentRequest,
} from '../task-comment/task-comment.domain';
import type {
  AddCommentResult,
  AttemptTaskCommentRequest,
  DeleteCommentResult,
  EditCommentResult,
  LoadCommentsResult,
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
    return toLoadEvent(result);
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
    return toAddEvent(result);
  } catch {
    return { type: 'addUnconfirmed' };
  }
}

export async function attemptCommentEdit(
  commentApi: TaskCommentApiInterface,
  request: UpdateTaskCommentRequest,
  signal: AbortSignal
): Promise<TaskCommentListEvent> {
  try {
    const result = await commentApi.editComment(request, signal);
    return toEditEvent(result);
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
    return toDeleteEvent(result);
  } catch {
    return { type: 'deleteUnconfirmed' };
  }
}

function toLoadEvent(result: LoadCommentsResult): TaskCommentListEvent {
  if (result.type === 'loaded') {
    return { type: 'loaded', comments: result.comments };
  }

  return { type: 'loadRefused', rejection: result.rejection };
}

function toAddEvent(result: AddCommentResult): TaskCommentListEvent {
  if (result.type === 'added') {
    return { type: 'added', comment: result.comment };
  }

  return { type: 'addRefused', rejection: result.rejection };
}

function toEditEvent(result: EditCommentResult): TaskCommentListEvent {
  if (result.type === 'edited') {
    return { type: 'edited', comment: result.comment };
  }

  return { type: 'editRefused', rejection: result.rejection };
}

function toDeleteEvent(result: DeleteCommentResult): TaskCommentListEvent {
  if (result.type === 'deleted') {
    return { type: 'deleted' };
  }

  return { type: 'deleteRefused', rejection: result.rejection };
}

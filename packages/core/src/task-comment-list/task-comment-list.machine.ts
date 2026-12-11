import { assertEvent, assign, setup } from 'xstate';

import {
  type AddTaskCommentRequest,
  commentTextSchema,
  type TaskCommentIdRequest,
  type TaskCommentsRequest,
  type UpdateTaskCommentRequest,
} from '../task-comment/task-comment.domain';
import { toAddedContents, toDeletedContents, toEditedContents } from './comment-list.helpers';
import {
  attemptCommentAdd,
  attemptCommentDelete,
  attemptCommentEdit,
  attemptCommentsLoad,
  createTaskCommentRequest,
} from './task-comment-requests.helpers';
import {
  initialTaskCommentListContents,
  type TaskCommentApiInterface,
  type TaskCommentListEffects,
  type TaskCommentListMachineTypes,
  type TaskCommentListPieceInput,
  type UnconfirmedCommentChange,
  type UnconfirmedCommentEventType,
} from './task-comment-list.domain';

const unconfirmedChangeByEvent: Record<UnconfirmedCommentEventType, UnconfirmedCommentChange> = {
  addUnconfirmed: 'add',
  editUnconfirmed: 'edit',
  deleteUnconfirmed: 'delete',
};

const clearedMessages = { rejection: null, unconfirmedChange: null };

export function createTaskCommentListMachine(
  commentApi: TaskCommentApiInterface,
  effects: TaskCommentListEffects,
  request: TaskCommentsRequest
) {
  return setup({
    types: {} as TaskCommentListMachineTypes,
    actors: {
      loadComments: createTaskCommentRequest(commentApi, attemptCommentsLoad),
      addComment: createTaskCommentRequest(commentApi, attemptCommentAdd),
      editComment: createTaskCommentRequest(commentApi, attemptCommentEdit),
      deleteComment: createTaskCommentRequest(commentApi, attemptCommentDelete),
    },
    guards: { textInvalid: isSubmittedTextInvalid },
    actions: {
      recordLoadedComments: assign(toLoadedContents),
      clearMessages: assign({ ...clearedMessages, textError: null, editTextError: null }),
      recordTextError: assign(toTextErrorContents),
      recordAddRequest: assign(toAddRequestContents),
      recordAddedComment: assign(toAddedContents),
      clearNewText: () => effects.clearNewText(),
      openEdit: assign(toOpenEditContents),
      closeEdit: assign({ editingCommentId: null, editTextError: null }),
      recordEditRequest: assign(toEditRequestContents),
      recordEditedComment: assign(toEditedContents),
      openDelete: assign(toOpenDeleteContents),
      closeDelete: assign({ deletingCommentId: null }),
      recordDeletedComment: assign(toDeletedContents),
      recordRefusal: assign(toRefusalContents),
      recordUnconfirmedChange: assign(toUnconfirmedContents),
    },
  }).createMachine({
    context: {
      ...initialTaskCommentListContents,
      taskId: request.taskId,
      addRequest: { taskId: request.taskId, text: '' },
      editRequest: { taskId: request.taskId, id: '', text: '' },
    },
    initial: 'loading',
    states: {
      loading: {
        invoke: { src: 'loadComments', input: readListRequest },
        on: {
          loaded: { target: 'ready', actions: 'recordLoadedComments' },
          loadRefused: { target: 'loadFailed', actions: 'recordRefusal' },
          loadFailed: 'loadFailed',
        },
      },
      loadFailed: { on: { retried: { target: 'loading', actions: 'clearMessages' } } },
      ready: {
        on: {
          newTextChanged: { actions: 'clearMessages' },
          submitted: [
            { guard: 'textInvalid', actions: 'recordTextError' },
            { target: 'adding', actions: 'recordAddRequest' },
          ],
          editRequested: { target: 'editing', actions: 'openEdit' },
          deleteRequested: { target: 'confirmingDelete', actions: 'openDelete' },
        },
      },
      adding: {
        invoke: { src: 'addComment', input: readAddRequest },
        on: {
          added: { target: 'ready', actions: ['recordAddedComment', 'clearNewText'] },
          addRefused: { target: 'ready', actions: 'recordRefusal' },
          addUnconfirmed: { target: 'ready', actions: 'recordUnconfirmedChange' },
        },
      },
      editing: {
        on: {
          editTextChanged: { actions: 'clearMessages' },
          editCanceled: { target: 'ready', actions: ['closeEdit', 'clearMessages'] },
          editSubmitted: [
            { guard: 'textInvalid', actions: 'recordTextError' },
            { target: 'savingEdit', actions: 'recordEditRequest' },
          ],
        },
      },
      savingEdit: {
        invoke: { src: 'editComment', input: readEditRequest },
        on: {
          edited: { target: 'ready', actions: ['recordEditedComment', 'closeEdit'] },
          editRefused: { target: 'editing', actions: 'recordRefusal' },
          editUnconfirmed: { target: 'editing', actions: 'recordUnconfirmedChange' },
        },
      },
      confirmingDelete: {
        on: {
          deleteCanceled: { target: 'ready', actions: 'closeDelete' },
          deleteConfirmed: 'deleting',
        },
      },
      deleting: {
        invoke: { src: 'deleteComment', input: readDeleteRequest },
        on: {
          deleted: { target: 'ready', actions: ['recordDeletedComment', 'closeDelete'] },
          deleteRefused: { target: 'ready', actions: ['recordRefusal', 'closeDelete'] },
          deleteUnconfirmed: {
            target: 'ready',
            actions: ['recordUnconfirmedChange', 'closeDelete'],
          },
        },
      },
    },
  });
}

function toLoadedContents({ event }: TaskCommentListPieceInput) {
  assertEvent(event, 'loaded');
  return { comments: event.comments };
}

function isSubmittedTextInvalid({ event }: TaskCommentListPieceInput): boolean {
  assertEvent(event, ['submitted', 'editSubmitted']);
  const text = commentTextSchema.safeParse(event.text);
  return !text.success;
}

function toTextErrorContents({ event }: TaskCommentListPieceInput) {
  assertEvent(event, ['submitted', 'editSubmitted']);
  const text = commentTextSchema.safeParse(event.text);
  const message = text.error?.issues[0]?.message ?? 'Enter a valid comment.';
  const field = event.type === 'submitted' ? 'textError' : 'editTextError';
  return { ...clearedMessages, [field]: message };
}

function toAddRequestContents({ context, event }: TaskCommentListPieceInput) {
  assertEvent(event, 'submitted');
  const text = commentTextSchema.parse(event.text);
  const addRequest: AddTaskCommentRequest = { taskId: context.taskId, text };
  return { ...clearedMessages, addRequest, textError: null };
}

function toOpenEditContents({ event }: TaskCommentListPieceInput) {
  assertEvent(event, 'editRequested');
  return { ...clearedMessages, editingCommentId: event.commentId, editTextError: null };
}

function toEditRequestContents({ context, event }: TaskCommentListPieceInput) {
  assertEvent(event, 'editSubmitted');
  const text = commentTextSchema.parse(event.text);
  const id = context.editingCommentId ?? '';
  const editRequest: UpdateTaskCommentRequest = { taskId: context.taskId, id, text };
  return { ...clearedMessages, editRequest, editTextError: null };
}

function toOpenDeleteContents({ event }: TaskCommentListPieceInput) {
  assertEvent(event, 'deleteRequested');
  return { ...clearedMessages, deletingCommentId: event.commentId };
}

function toRefusalContents({ event }: TaskCommentListPieceInput) {
  assertEvent(event, ['loadRefused', 'addRefused', 'editRefused', 'deleteRefused']);
  return { rejection: event.rejection };
}

function toUnconfirmedContents({ event }: TaskCommentListPieceInput) {
  assertEvent(event, ['addUnconfirmed', 'editUnconfirmed', 'deleteUnconfirmed']);
  return { unconfirmedChange: unconfirmedChangeByEvent[event.type] };
}

function readListRequest({ context }: TaskCommentListPieceInput): TaskCommentsRequest {
  return { taskId: context.taskId };
}

function readAddRequest({ context }: TaskCommentListPieceInput): AddTaskCommentRequest {
  return context.addRequest;
}

function readEditRequest({ context }: TaskCommentListPieceInput): UpdateTaskCommentRequest {
  return context.editRequest;
}

function readDeleteRequest({ context }: TaskCommentListPieceInput): TaskCommentIdRequest {
  return { taskId: context.taskId, id: context.deletingCommentId ?? '' };
}

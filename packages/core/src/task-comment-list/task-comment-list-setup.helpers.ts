import { and, assign, emit, not, or, setup, stateIn } from 'xstate';

import { toRetryDelay } from '../editor/editor-regions.helpers';
import { typedChangeSaveDelayMilliseconds } from '../task-editor/task-editor-delays.domain';
import {
  hasSendableDraft,
  hasUnsavedDraft,
  isShownComment,
  isTypedText,
  toChangedTextContents,
  toClosedContents,
  toDeletedContents,
  toDeleteProblemContents,
  toDeleteStartedContents,
  toLeftContents,
  toLoadedContents,
  toLoadRefusalContents,
  toOpenDeleteContents,
  toRestoredContents,
  toSavedContents,
  toSaveRefusalContents,
  toSentContents,
  toShownRefusalContents,
  toStartedContents,
} from './comment-list-changes.helpers';
import type {
  TaskCommentApiInterface,
  TaskCommentListMachineTypes,
} from './task-comment-list.domain';
import {
  attemptCommentDelete,
  attemptCommentSave,
  attemptCommentsLoad,
  createTaskCommentRequest,
} from './task-comment-requests.helpers';

const isUnsent = or([
  stateIn('#taskComments.open.autosave.retrying'),
  stateIn('#taskComments.open.autosave.refused'),
]);

const isSettled = and([not('hasUnsavedDraft'), stateIn('#taskComments.open.autosave.saved')]);

export function setupTaskCommentList(commentApi: TaskCommentApiInterface) {
  return setup({
    types: {} as TaskCommentListMachineTypes,
    actors: {
      loadComments: createTaskCommentRequest(commentApi, attemptCommentsLoad),
      saveComment: createTaskCommentRequest(commentApi, attemptCommentSave),
      deleteComment: createTaskCommentRequest(commentApi, attemptCommentDelete),
    },
    delays: {
      typedChangeSaveDelay: typedChangeSaveDelayMilliseconds,
      retryDelay: toRetryDelay,
    },
    guards: {
      isTypedText,
      isShownComment,
      hasSendableDraft,
      hasUnsavedDraft,
      hasNoUnsavedDraft: not('hasUnsavedDraft'),
      isSettled,
      isUnsent,
    },
    actions: {
      recordLoadedComments: assign(toLoadedContents),
      recordLoadRefusal: assign(toLoadRefusalContents),
      recordSaveRefusal: assign(toSaveRefusalContents),
      showRefusal: assign(toShownRefusalContents),
      clearRefusal: assign({ rejection: null, refusals: [] }),
      recordStart: assign(toStartedContents),
      recordText: assign(toChangedTextContents),
      recordLeft: assign(toLeftContents),
      recordClosed: assign(toClosedContents),
      recordRestored: assign(toRestoredContents),
      recordSent: assign(toSentContents),
      recordSaved: assign(toSavedContents),
      countRetry: assign({ retryCount: ({ context }) => context.retryCount + 1 }),
      dropDrafts: assign({ drafts: [] }),
      openDelete: assign(toOpenDeleteContents),
      closeDelete: assign({ deletingCommentId: null }),
      startDelete: assign(toDeleteStartedContents),
      recordDeleted: assign(toDeletedContents),
      recordDeleteProblem: assign(toDeleteProblemContents),
      announceReadyToLeave: emit({ type: 'readyToLeave' }),
    },
  });
}

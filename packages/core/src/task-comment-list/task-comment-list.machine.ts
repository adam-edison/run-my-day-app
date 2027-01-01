import { readListRequest } from './comment-list-changes.helpers';
import {
  autosaveRegion,
  deletionRegion,
  leaveRegion,
  refreshRegion,
} from './comment-list-regions.helpers';
import { setupTaskCommentList } from './task-comment-list-setup.helpers';
import type { TaskCommentApiInterface, TaskCommentListInput } from './task-comment-list.domain';

const loadAgain = { target: 'loading', actions: 'clearRefusal' } as const;

export function createTaskCommentListMachine(
  commentApi: TaskCommentApiInterface,
  input: TaskCommentListInput
) {
  return setupTaskCommentList(commentApi).createMachine({
    id: 'taskComments',
    context: {
      ...input,
      comments: [],
      drafts: [],
      rowKeys: {},
      sentDraft: null,
      refusals: [],
      deletingCommentId: null,
      deletingDraft: null,
      rejection: null,
      deleteProblem: null,
      retryCount: 0,
    },
    initial: 'loading',
    states: {
      loading: {
        invoke: { src: 'loadComments', input: readListRequest },
        on: {
          loaded: { target: 'open', actions: 'recordLoadedComments' },
          loadRefused: { target: 'loadFailed', actions: 'recordLoadRefusal' },
          loadFailed: 'loadFailed',
          changeNoticed: { target: 'loading', reenter: true },
        },
      },
      loadFailed: {
        on: { retried: loadAgain, changeNoticed: loadAgain, refreshed: loadAgain },
      },
      open: {
        type: 'parallel',
        states: {
          autosave: autosaveRegion,
          deletion: deletionRegion,
          leave: leaveRegion,
          refresh: refreshRegion,
        },
      },
    },
  });
}

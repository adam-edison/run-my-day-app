import { findSaveStatus } from '../editor/save-status.helpers';
import { findUnsavedDrafts, toCommentRows } from './comment-drafts.helpers';
import type { TaskCommentListSnapshot } from './task-comment-list-actor.domain';
import type { DeleteDialogPhase, TaskCommentListState } from './task-comment-list.domain';

const deleteDialogPhases: DeleteDialogPhase[] = ['confirming', 'deleting'];

export function toTaskCommentListState(snapshot: TaskCommentListSnapshot): TaskCommentListState {
  const { context, value } = snapshot;
  const { rejection, deleteProblem } = context;
  const deleteDialog = deleteDialogPhases.find(phase =>
    snapshot.matches({ open: { deletion: phase } })
  );
  return {
    phase: typeof value === 'string' ? value : 'open',
    rows: toCommentRows(context),
    unsavedDrafts: findUnsavedDrafts(context),
    saveStatus: findSaveStatus(
      state =>
        state !== 'resuming' &&
        state !== 'invalid' &&
        snapshot.matches({ open: { autosave: state } })
    ),
    deleteDialog: deleteDialog ?? 'closed',
    isConfirmingLeave: snapshot.matches({ open: { leave: 'confirming' } }),
    rejection,
    deleteProblem,
  };
}

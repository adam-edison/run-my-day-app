import type { SaveStatus, SaveTiming } from '../task-editor/task-editor.domain';
import type {
  AddTaskCommentRequest,
  EditTaskCommentRequest,
  TaskComment,
  TaskCommentIdRequest,
  TaskCommentsRequest,
} from '../task-comment/task-comment.domain';

export type TaskCommentRejection =
  'invalidText' | 'notFound' | 'unauthorized' | 'forbidden' | 'taskLocked';

interface TaskCommentRefusal {
  type: 'rejected';
  rejection: TaskCommentRejection;
}

export type LoadCommentsResult = { type: 'loaded'; comments: TaskComment[] } | TaskCommentRefusal;

export type AddCommentResult = { type: 'added'; comment: TaskComment } | TaskCommentRefusal;

export type EditCommentResult = { type: 'edited'; comment: TaskComment } | TaskCommentRefusal;

export type DeleteCommentResult = { type: 'deleted' } | TaskCommentRefusal;

export interface TaskCommentApiInterface {
  listComments(request: TaskCommentsRequest, signal: AbortSignal): Promise<LoadCommentsResult>;
  addComment(request: AddTaskCommentRequest, signal: AbortSignal): Promise<AddCommentResult>;
  editComment(request: EditTaskCommentRequest, signal: AbortSignal): Promise<EditCommentResult>;
  deleteComment(request: TaskCommentIdRequest, signal: AbortSignal): Promise<DeleteCommentResult>;
}

export interface CommentDraft {
  key: string;
  commentId: string | null;
  text: string;
  isOpen: boolean;
}

export interface CommentRow {
  key: string;
  commentId: string | null;
  createdAt: string | null;
  text: string;
}

export interface TaskCommentListInput {
  taskId: string;
  editEventId: string;
}

export type RowKeys = Record<string, string | undefined>;

interface CommentRefusal {
  key: string;
  rejection: TaskCommentRejection;
}

export interface TaskCommentListContext extends TaskCommentListInput {
  comments: TaskComment[];
  drafts: CommentDraft[];
  rowKeys: RowKeys;
  sentDraft: CommentDraft | null;
  refusals: CommentRefusal[];
  deletingCommentId: string | null;
  deletingDraft: CommentDraft | null;
  rejection: TaskCommentRejection | null;
  deleteProblem: TaskCommentRejection | 'unconfirmed' | 'deletedElsewhere' | null;
  retryCount: number;
}

export type CommentContents = Pick<TaskCommentListContext, 'comments' | 'drafts' | 'rowKeys'>;

type TaskCommentListPhase = 'loading' | 'loadFailed' | 'open';

export type DeleteDialogPhase = 'closed' | 'confirming' | 'deleting';

export interface TaskCommentListState extends Pick<
  TaskCommentListContext,
  'rejection' | 'deleteProblem'
> {
  phase: TaskCommentListPhase;
  rows: CommentRow[];
  unsavedDrafts: CommentDraft[];
  saveStatus: SaveStatus;
  deleteDialog: DeleteDialogPhase;
  isConfirmingLeave: boolean;
}

export type TaskCommentListEvent =
  | { type: 'retried' }
  | { type: 'changeNoticed' }
  | { type: 'refreshed' }
  | { type: 'commentStarted'; key: string; text: string }
  | { type: 'textChanged'; key: string; text: string; timing: SaveTiming }
  | { type: 'commentLeft'; key: string }
  | { type: 'commentsClosed' }
  | { type: 'draftsRestored'; drafts: CommentDraft[] }
  | { type: 'leaveRequested' }
  | { type: 'leaveCanceled' }
  | { type: 'changesDiscarded' }
  | { type: 'deleteRequested'; commentId: string }
  | { type: 'deleteCanceled' }
  | { type: 'deleteConfirmed' }
  | { type: 'loaded'; comments: TaskComment[] }
  | { type: 'loadRefused'; rejection: TaskCommentRejection }
  | { type: 'loadFailed' }
  | { type: 'saved'; comment: TaskComment }
  | { type: 'saveRefused'; rejection: TaskCommentRejection }
  | { type: 'saveUnconfirmed' }
  | { type: 'deleted' }
  | { type: 'deleteRefused'; rejection: TaskCommentRejection }
  | { type: 'deleteUnconfirmed' };

export interface TaskCommentListMachineTypes {
  context: TaskCommentListContext;
  events: TaskCommentListEvent;
  emitted: { type: 'readyToLeave' };
}

export interface TaskCommentListPieceInput {
  context: TaskCommentListContext;
  event: TaskCommentListEvent;
}

export interface SaveCommentRequest extends TaskCommentListInput {
  draft: CommentDraft;
}

export type AttemptTaskCommentRequest<Request extends TaskCommentsRequest> = (
  api: TaskCommentApiInterface,
  request: Request,
  signal: AbortSignal
) => Promise<TaskCommentListEvent>;

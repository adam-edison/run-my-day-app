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

export interface TaskCommentListEffects {
  clearNewText(): void;
  setEditText(text: string): void;
}

type TaskCommentListPhase =
  | 'loading'
  | 'loadFailed'
  | 'ready'
  | 'adding'
  | 'editing'
  | 'savingEdit'
  | 'confirmingDelete'
  | 'deleting';

export type UnconfirmedCommentChange = 'add' | 'edit' | 'delete';

interface TaskCommentListContents {
  comments: TaskComment[];
  textError: string | null;
  editTextError: string | null;
  editingCommentId: string | null;
  deletingCommentId: string | null;
  rejection: TaskCommentRejection | null;
  unconfirmedChange: UnconfirmedCommentChange | null;
}

export interface TaskCommentListState extends TaskCommentListContents {
  phase: TaskCommentListPhase;
  newText: string;
  editText: string;
}

export interface TaskCommentListInput {
  taskId: string;
  editEventId: string;
}

interface TaskCommentListContext extends TaskCommentListContents, TaskCommentListInput {
  addRequest: AddTaskCommentRequest;
  editRequest: EditTaskCommentRequest;
}

export type TaskCommentListEvent =
  | { type: 'retried' }
  | { type: 'newTextChanged' }
  | { type: 'submitted'; text: string; operationId: string }
  | { type: 'editRequested'; commentId: string }
  | { type: 'editTextChanged' }
  | { type: 'editSubmitted'; text: string }
  | { type: 'editCanceled' }
  | { type: 'deleteRequested'; commentId: string }
  | { type: 'deleteCanceled' }
  | { type: 'deleteConfirmed' }
  | { type: 'loaded'; comments: TaskComment[] }
  | { type: 'loadRefused'; rejection: TaskCommentRejection }
  | { type: 'loadFailed' }
  | { type: 'added'; comment: TaskComment }
  | { type: 'addRefused'; rejection: TaskCommentRejection }
  | { type: 'addUnconfirmed' }
  | { type: 'edited'; comment: TaskComment }
  | { type: 'editRefused'; rejection: TaskCommentRejection }
  | { type: 'editUnconfirmed' }
  | { type: 'deleted' }
  | { type: 'deleteRefused'; rejection: TaskCommentRejection }
  | { type: 'deleteUnconfirmed' };

export type UnconfirmedCommentEventType =
  'addUnconfirmed' | 'editUnconfirmed' | 'deleteUnconfirmed';

export interface TaskCommentListMachineTypes {
  context: TaskCommentListContext;
  events: TaskCommentListEvent;
}

export interface TaskCommentListPieceInput {
  context: TaskCommentListContext;
  event: TaskCommentListEvent;
}

export type AttemptTaskCommentRequest<Request extends TaskCommentsRequest> = (
  api: TaskCommentApiInterface,
  request: Request,
  signal: AbortSignal
) => Promise<TaskCommentListEvent>;

export const clearedMessages = { rejection: null, unconfirmedChange: null };

export const initialTaskCommentListContents: TaskCommentListContents = {
  comments: [],
  textError: null,
  editTextError: null,
  editingCommentId: null,
  deletingCommentId: null,
  rejection: null,
  unconfirmedChange: null,
};

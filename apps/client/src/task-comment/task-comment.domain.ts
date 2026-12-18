import type { DayAndTimeHistory } from '@run-my-day/core/day-and-time';
import type { TaskComment } from '@run-my-day/core/task-comment';
import type { TaskCommentListState } from '@run-my-day/core/task-comment-list';

import type { ServerConnectionInterface } from '../server-connection/server-connection.domain';
import type { ImageUploadControls } from '../task-image/task-image.domain';

export interface TaskCommentApiClientInput {
  serverConnection: ServerConnectionInterface;
}

export interface TaskCommentsProps {
  taskId: string;
  dayAndTimeHistory: DayAndTimeHistory;
  today: string;
  isReadOnly: boolean;
  canEdit: boolean;
}

export interface KeptCommentEdit {
  commentId: string;
  text: string;
}

export interface TaskCommentRowProps {
  comment: TaskComment;
  dateText: string;
  canChange: boolean;
  onEdit: (commentId: string) => void;
  onDelete: (commentId: string) => void;
}

export interface TaskCommentAddFormProps {
  text: string;
  textError: string | null;
  saveError: string | null;
  canAdd: boolean;
  isSaving: boolean;
  isUnconfirmed: boolean;
  canAddImage: boolean;
  imageUpload: ImageUploadControls;
  onChangeText: (text: string) => void;
  onAdd: () => void;
}

export interface TaskCommentEditFormProps {
  text: string;
  textError: string | null;
  isSaving: boolean;
  canChange: boolean;
  onChangeText: (text: string) => void;
  onSave: () => void;
  onCancel: () => void;
}

interface TaskCommentActions {
  retryLoad(): void;
  changeNewText(value: string): void;
  addComment(): void;
  startEdit(commentId: string): void;
  changeEditText(value: string): void;
  saveEdit(): void;
  cancelEdit(): void;
  requestDelete(commentId: string): void;
  cancelDelete(): void;
  confirmDelete(): void;
}

export interface TaskCommentListProps {
  state: TaskCommentListState;
  actions: TaskCommentActions;
  saveError: string | null;
  dayAndTimeHistory: DayAndTimeHistory;
  today: string;
  canEdit: boolean;
}

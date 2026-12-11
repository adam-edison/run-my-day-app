import type { TaskComment } from '@run-my-day/core/task-comment';

import type { ServerConnectionInterface } from '../server-connection/server-connection.domain';

export interface TaskCommentApiClientInput {
  serverConnection: ServerConnectionInterface;
}

export interface TaskCommentsProps {
  taskId: string;
  onDraftChange: (hasDraft: boolean) => void;
}

export interface TaskCommentRowProps {
  comment: TaskComment;
  canEdit: boolean;
  onEdit: (commentId: string) => void;
  onDelete: (commentId: string) => void;
}

export interface TaskCommentEditFormProps {
  text: string;
  textError: string | null;
  isSaving: boolean;
  onChangeText: (text: string) => void;
  onSave: () => void;
  onCancel: () => void;
}

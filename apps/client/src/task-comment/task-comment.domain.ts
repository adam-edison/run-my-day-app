import type { DayAndTimeHistory } from '@run-my-day/core/day-and-time';
import type { CommentRow } from '@run-my-day/core/task-comment-list';

import type { NoteHeaderControls, TextHeaders } from '../task/notes.domain';
import type { ServerConnectionInterface } from '../server-connection/server-connection.domain';
import type { useCommentImage } from './hooks/use-comment-image.hook';
import type { useTaskComments } from './hooks/use-task-comments.hook';

export interface TaskCommentApiClientInput {
  serverConnection: ServerConnectionInterface;
}

export type TaskCommentControls = ReturnType<typeof useTaskComments>;

export interface CommentCursor {
  key: string;
  cursor: number;
}

export interface TaskCommentsProps {
  comments: TaskCommentControls;
  headers: NoteHeaderControls;
  image: ReturnType<typeof useCommentImage>;
  dayAndTimeHistory: DayAndTimeHistory;
  today: string;
  canEdit: boolean;
}

export interface TaskCommentRowProps {
  row: CommentRow;
  headers: TextHeaders;
  dayAndTimeHistory: DayAndTimeHistory;
  today: string;
  canEdit: boolean;
  onChange: (text: string) => void;
  onMoveCursor: (cursor: number) => void;
  onLeave: () => void;
  onDelete: (commentId: string) => void;
}

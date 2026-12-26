interface TextChange {
  old: string | null;
  new: string | null;
}

export interface LoggedEvent {
  itemType: string;
  taskId: string;
  eventType: string;
  changes: { text: TextChange };
}

export interface CommentEvent extends TextChange {
  taskId: string;
  eventType: string;
}

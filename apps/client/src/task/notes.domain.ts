import type { NoteBlock, NoteHeading, NoteSpan, NoteText } from '@run-my-day/core/task-notes';
import type { ReactNode } from 'react';
import type { TextProps } from 'react-native';

import type { useNoteHeaders } from './hooks/use-note-headers.hook';
import type { OpenTask } from './open-task.domain';

export const NOTES_PLACE = 'notes';

export type NoteHeaderControls = ReturnType<typeof useNoteHeaders>;

export interface TextHeaders {
  expandedKeys: string[];
  switchHeader: (key: string) => void;
  expandAll: (text: string) => void;
}

export interface AllHeadersButtonProps {
  subject: 'notes' | 'comments';
  texts: NoteText[];
  headers: NoteHeaderControls;
}

export interface TaskNotesProps {
  headers: NoteHeaderControls;
  notes: string;
  notesError: string | null;
  canEdit: boolean;
  image: OpenTask['notesImage'];
  onChangeNotes: (notes: string) => void;
}

export interface NotesRowProps {
  notes: string;
  commentCount: number | null;
  onPress: () => void;
}

interface MarkdownTextProps {
  label: string;
  placeholder: string;
  text: string;
  errorMessage: string | null;
  onChange: (text: string) => void;
  onMoveCursor: (cursor: number) => void;
}

export interface MarkdownFieldProps extends MarkdownTextProps {
  emptyText: string;
  canEdit: boolean;
  headers: TextHeaders;
  isOpenAtStart?: boolean;
  onLeave?: () => void;
}

export interface MarkdownInputProps extends MarkdownTextProps {
  isFocusedAtStart: boolean;
  caret: number | null;
  onReleaseCaret: () => void;
  onFocus: () => void;
  onBlur: (cursor: number | null) => void;
}

export interface FormattedNotesProps {
  label: string;
  notes: string;
  headers: TextHeaders;
  editEnd: number | null;
  canEdit: boolean;
  onEdit: (caret: number) => void;
}

export interface ScreenPoint {
  x: number;
  y: number;
}

export interface CaretPoint {
  node: Node;
  offset: number;
}

export interface NoteBlocksProps {
  blocks: NoteBlock[];
}

export interface NoteImageProps {
  block: Extract<NoteBlock, { type: 'image' }>;
}

export interface NoteBlockViewProps {
  block: NoteBlock;
}

export interface NoteHeaderProps {
  heading: NoteHeading;
  children: ReactNode;
}

export interface NoteTextProps extends TextProps {
  spans: NoteSpan[];
}

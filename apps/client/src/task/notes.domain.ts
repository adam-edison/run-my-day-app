import type { NoteBlock, NoteSpan } from '@run-my-day/core/task-notes';
import type { ReactNode } from 'react';
import type { TextProps } from 'react-native';

import type { OpenTask } from './open-task.domain';

export interface TaskNotesProps {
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
  isOpenAtStart?: boolean;
  onLeave?: () => void;
}

export interface MarkdownInputProps extends MarkdownTextProps {
  isFocusedAtStart: boolean;
  caret: number | null;
  onReleaseCaret: () => void;
  onFocus: () => void;
  onBlur: () => void;
}

export interface FormattedNotesProps {
  label: string;
  notes: string;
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

export interface NoteSectionProps {
  summary: string;
  children: ReactNode;
}

export interface NoteTextProps extends TextProps {
  spans: NoteSpan[];
}

import type { NoteBlock, NoteSpan } from '@run-my-day/core/task-notes';
import type { ReactNode } from 'react';
import type { TextProps } from 'react-native';

export interface TaskNotesProps {
  taskId: string;
  notes: string;
  notesError: string | null;
  canEdit: boolean;
  isReadOnly: boolean;
  onChangeNotes: (notes: string) => void;
}

export interface FormattedNotesProps {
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

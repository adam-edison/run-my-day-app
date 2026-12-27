export type {
  ExpandedHeaders,
  NoteBlock,
  NoteHeading,
  NoteSource,
  NoteSpan,
  NoteText,
  NoteTextChange,
} from './task-notes.domain';
export {
  changeNoteText,
  noExpandedHeaders,
  startNoteEdit,
  switchAllHeaders,
  switchHeader,
  toAllHeadersSwitch,
} from './expanded-headers.helpers';
export { toNotesFirstLine } from './task-notes-first-line.helpers';
export { toNoteBlocks } from './task-notes.helpers';

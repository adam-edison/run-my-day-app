export type { NoteBlock, NoteHeading, NoteSource, NoteSpan, NoteText } from './task-notes.domain';
export {
  expandAllHeaders,
  noExpandedHeaders,
  switchAllHeaders,
  switchHeader,
  toAllHeadersSwitch,
} from './expanded-headers.helpers';
export { toNotesFirstLine } from './task-notes-first-line.helpers';
export { toNoteBlocks } from './task-notes.helpers';

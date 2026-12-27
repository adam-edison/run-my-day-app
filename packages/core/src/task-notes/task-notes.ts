export type { NoteBlock, NoteHeading, NoteSource, NoteSpan, NoteText } from './task-notes.domain';
export {
  expandHeaders,
  noCollapsedHeaders,
  switchAllHeaders,
  switchHeader,
  toAllHeadersSwitch,
} from './collapsed-headers.helpers';
export { toNotesFirstLine } from './task-notes-first-line.helpers';
export { toNoteBlocks } from './task-notes.helpers';

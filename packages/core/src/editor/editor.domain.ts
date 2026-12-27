export type EditorPhase =
  | 'loading'
  | 'loadFailed'
  | 'ready'
  | 'confirmingLeave'
  | 'confirmingArchive'
  | 'archiving'
  | 'restoring'
  | 'done';

export type AutosaveState = 'waiting' | 'saving' | 'resuming' | 'invalid' | 'retrying' | 'refused';

export interface KeyedDraft {
  key: string;
}

export type EntryListEvent =
  | { type: 'entryMoved'; key: string; toIndex: number }
  | { type: 'dragStarted' }
  | { type: 'dragEnded' }
  | { type: 'selectStarted' }
  | { type: 'entryToggled'; key: string }
  | { type: 'allSelected' }
  | { type: 'noneSelected' }
  | { type: 'selectedRemoved' }
  | { type: 'selectEnded' };

export interface EditorDrafts<Draft> {
  savedDraft: Draft;
  sentDraft: Draft | null;
  draft: Draft;
}

export type MergeDrafts<Draft> = (base: Draft, own: Draft, latest: Draft) => Draft;

export interface RetryInput {
  context: { retryCount: number };
}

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

export interface RetryInput {
  context: { retryCount: number };
}

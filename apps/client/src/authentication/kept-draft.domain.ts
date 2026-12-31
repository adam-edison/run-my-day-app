import type { SaveStatus } from '@run-my-day/core/task-editor';

export interface KeptDraft<Draft> {
  saved: Draft;
  draft: Draft;
}

export interface KeptDraftInput<Draft> {
  name: string;
  isOpen: boolean;
  saveStatus: SaveStatus;
  drafts: { savedDraft: Draft; draft: Draft };
  send: (event: { type: 'draftRestored' } & KeptDraft<Draft>) => void;
}

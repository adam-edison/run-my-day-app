import type { RoutineDraft } from './routine-editor.domain';

export interface KeptRoutineDraft {
  saved: RoutineDraft;
  draft: RoutineDraft;
}

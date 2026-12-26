import type { ItemOrder } from '../change/item-changes.domain';
import type { EntryDraft, RoutineDraft } from './routine-editor.domain';

export interface RoutineDraftChange {
  name?: string;
  added: EntryDraft[];
  deletedKeys: string[];
  order?: ItemOrder;
}

export interface KeptRoutineDraft {
  saved: RoutineDraft;
  draft: RoutineDraft;
}

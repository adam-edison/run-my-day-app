import type { ItemOrder } from '../change/item-changes.domain';
import type { KeyedDraft } from './editor.domain';

export interface ListDraft<Entry extends KeyedDraft> {
  name: string;
  entries: Entry[];
}

export interface ListDraftChange<Entry extends KeyedDraft> {
  name?: string;
  added: Entry[];
  deletedKeys: string[];
  order?: ItemOrder;
}

export interface ListSaveRequest<EntryRequest> {
  id: string;
  name?: string;
  entryChanges?: { added: EntryRequest[]; deletedIds: string[]; order?: ItemOrder };
}

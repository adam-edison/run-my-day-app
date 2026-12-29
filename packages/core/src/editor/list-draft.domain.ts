import type { ItemOrder } from '../change/item-changes.domain';
import type { KeyedDraft } from './editor.domain';

export interface ListFields {
  name: string;
  announcesStart?: boolean | undefined;
  announcesEnd?: boolean | undefined;
}

export interface ListDraft<Entry extends KeyedDraft> extends ListFields {
  entries: Entry[];
}

export interface ListDraftChange<Entry extends KeyedDraft> extends Partial<ListFields> {
  added: Entry[];
  deletedKeys: string[];
  order?: ItemOrder;
}

export interface ListSaveRequest<EntryRequest> extends Partial<ListFields> {
  id: string;
  entryChanges?: { added: EntryRequest[]; deletedIds: string[]; order?: ItemOrder };
}

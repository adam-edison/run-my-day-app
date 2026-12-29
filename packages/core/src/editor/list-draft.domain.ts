import type { ItemOrder } from '../change/item-changes.domain';
import type { KeyedDraft } from './editor.domain';

export interface ListFields {
  name: string;
}

export type ListDraft<Entry extends KeyedDraft, Fields extends ListFields = ListFields> = Fields & {
  entries: Entry[];
};

export type ListDraftChange<
  Entry extends KeyedDraft,
  Fields extends ListFields = ListFields,
> = Partial<Fields> & { added: Entry[]; deletedKeys: string[]; order?: ItemOrder };

export type ListSaveRequest<
  EntryRequest,
  Fields extends ListFields = ListFields,
> = Partial<Fields> & {
  id: string;
  entryChanges?: { added: EntryRequest[]; deletedIds: string[]; order?: ItemOrder };
};

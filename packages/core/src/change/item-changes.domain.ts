import { z } from 'zod';

const itemIdSchema = z.uuid();

export const itemIdsSchema = z.array(itemIdSchema);

export const itemIdentityShape = { id: itemIdSchema };

export const itemOrderSchema = z.strictObject({ ids: itemIdsSchema, isReordered: z.boolean() });

export type ItemOrder = z.infer<typeof itemOrderSchema>;

export interface Identified {
  id: string;
}

export type ItemEdit<Item extends Identified> = Partial<Omit<Item, 'id'>> & Identified;

export interface ItemChanges<Item extends Identified, Edit extends Identified = ItemEdit<Item>> {
  added: Item[];
  changed: Edit[];
  deletedIds: string[];
}

export interface EntryListChanges<Entry extends Identified> {
  added: Entry[];
  changed?: Identified[];
  deletedIds: string[];
  order?: ItemOrder;
}

export interface SupersededOrder {
  older: ItemOrder | undefined;
  newer: ItemOrder | undefined;
  hasAddedItems: boolean;
}

export interface OrderedItems {
  keptIds: string[];
  addedIds: string[];
  order: ItemOrder | undefined;
}

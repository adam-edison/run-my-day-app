import type { z } from 'zod';

export type CreateItemResult<Item, Rejection> =
  { type: 'created'; item: Item } | { type: 'rejected'; rejection: Rejection };

export interface ListScreenInput<Item, Request, Rejection> {
  loadItems(signal: AbortSignal): Promise<Item[]>;
  createItem(request: Request, signal: AbortSignal): Promise<CreateItemResult<Item, Rejection>>;
  parseText(text: string): z.ZodSafeParseResult<Request>;
  clearText(): void;
}

export type ListScreenPhase = 'loading' | 'loadFailed' | 'ready' | 'saving' | 'saveUnconfirmed';

export interface ListScreenContext<Item, Rejection> {
  items: Item[];
  textError: string | null;
  saveRejection: Rejection | null;
  refreshPending: boolean;
}

export type ListScreenEvent<Item, Rejection> =
  | { type: 'textChanged' }
  | { type: 'submitted'; text: string }
  | { type: 'refreshed' }
  | { type: 'loaded'; items: Item[] }
  | { type: 'loadFailed' }
  | { type: 'saved'; item: Item }
  | { type: 'saveRefused'; rejection: Rejection }
  | { type: 'saveUnconfirmed' };

export interface ListScreenPieceInput<Item, Rejection> {
  context: ListScreenContext<Item, Rejection>;
  event: ListScreenEvent<Item, Rejection>;
}

export interface ListScreenMachineTypes<Item, Rejection> {
  context: ListScreenContext<Item, Rejection>;
  events: ListScreenEvent<Item, Rejection>;
}

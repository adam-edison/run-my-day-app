import { assertEvent, assign, enqueueActions, fromCallback, setup } from 'xstate';

import type {
  CreateItemResult,
  ListScreenContext,
  ListScreenEvent,
  ListScreenInput,
  ListScreenMachineTypes,
  ListScreenPieceInput,
} from './list-screen.domain';

export function createListScreenMachine<Item extends { id: string }, Request, Rejection>(
  input: ListScreenInput<Item, Request, Rejection>
) {
  const initialContext: ListScreenContext<Item, Rejection> = {
    items: [],
    textError: null,
    saveRejection: null,
    refreshPending: false,
  };

  return setup({
    types: {} as ListScreenMachineTypes<Item, Rejection>,
    actors: {
      loadItems: createLoadRequest(input),
      createItem: createSaveRequest(input),
    },
    guards: {
      textInvalid: ({ event }: ListScreenPieceInput<Item, Rejection>) =>
        !parseSubmittedText(input, event).success,
    },
    actions: {
      recordLoadedItems: assign(({ event }: ListScreenPieceInput<Item, Rejection>) => {
        assertEvent(event, 'loaded');
        return { items: event.items };
      }),
      clearTextErrors: assign({ textError: null, saveRejection: null }),
      recordTextError: assign(({ event }: ListScreenPieceInput<Item, Rejection>) => {
        const parsed = parseSubmittedText(input, event);
        const message = parsed.error?.issues[0]?.message ?? null;
        return { textError: message };
      }),
      clearSaveRejection: assign({ saveRejection: null }),
      recordSavedItem: assign(({ context, event }: ListScreenPieceInput<Item, Rejection>) => {
        assertEvent(event, 'saved');
        return { items: mergeItem(context.items, event.item), textError: null };
      }),
      recordSaveRefusal: assign(({ event }: ListScreenPieceInput<Item, Rejection>) => {
        assertEvent(event, 'saveRefused');
        return { saveRejection: event.rejection };
      }),
      deferRefresh: assign({ refreshPending: true }),
      clearPendingRefresh: assign({ refreshPending: false }),
      refreshIfPending: enqueueActions(({ context, enqueue }) => {
        if (context.refreshPending) {
          enqueue.raise({ type: 'refreshed' });
        }
      }),
      clearText: () => input.clearText(),
    },
  }).createMachine({
    context: initialContext,
    initial: 'loading',
    states: {
      loading: {
        entry: 'clearPendingRefresh',
        invoke: { src: 'loadItems' },
        on: {
          loaded: { target: 'ready', actions: 'recordLoadedItems' },
          loadFailed: 'loadFailed',
        },
      },
      loadFailed: { on: { refreshed: 'loading' } },
      ready: {
        on: {
          refreshed: 'loading',
          textChanged: { actions: 'clearTextErrors' },
          submitted: [
            { guard: 'textInvalid', actions: 'recordTextError' },
            { target: 'saving', actions: 'clearSaveRejection' },
          ],
        },
      },
      saving: {
        invoke: {
          src: 'createItem',
          input: ({ event }) => readSubmittedText(event),
        },
        on: {
          refreshed: { actions: 'deferRefresh' },
          saved: { target: 'ready', actions: ['recordSavedItem', 'clearText', 'refreshIfPending'] },
          saveRefused: { target: 'ready', actions: ['recordSaveRefusal', 'refreshIfPending'] },
          saveUnconfirmed: { target: 'saveUnconfirmed', actions: 'refreshIfPending' },
        },
      },
      saveUnconfirmed: { on: { refreshed: 'loading' } },
    },
  });
}

function parseSubmittedText<Item, Request, Rejection>(
  input: ListScreenInput<Item, Request, Rejection>,
  event: ListScreenEvent<Item, Rejection>
) {
  assertEvent(event, 'submitted');
  return input.parseText(event.text);
}

function readSubmittedText<Item, Rejection>(event: ListScreenEvent<Item, Rejection>): string {
  assertEvent(event, 'submitted');
  return event.text;
}

function createLoadRequest<Item, Request, Rejection>(
  input: ListScreenInput<Item, Request, Rejection>
) {
  return fromCallback<ListScreenEvent<Item, Rejection>>(({ sendBack }) => {
    const controller = new AbortController();
    const answer = attemptLoad(input, controller.signal);
    void answer.then(sendBack);

    return () => controller.abort();
  });
}

async function attemptLoad<Item, Request, Rejection>(
  input: ListScreenInput<Item, Request, Rejection>,
  signal: AbortSignal
): Promise<ListScreenEvent<Item, Rejection>> {
  try {
    const items = await input.loadItems(signal);
    return { type: 'loaded', items };
  } catch {
    return { type: 'loadFailed' };
  }
}

function createSaveRequest<Item, Request, Rejection>(
  input: ListScreenInput<Item, Request, Rejection>
) {
  return fromCallback<ListScreenEvent<Item, Rejection>, string>(({ input: text, sendBack }) => {
    const controller = new AbortController();
    const answer = attemptSave(input, text, controller.signal);
    void answer.then(sendBack);

    return () => controller.abort();
  });
}

async function attemptSave<Item, Request, Rejection>(
  input: ListScreenInput<Item, Request, Rejection>,
  text: string,
  signal: AbortSignal
): Promise<ListScreenEvent<Item, Rejection>> {
  try {
    const request = input.parseText(text);

    if (!request.success) {
      throw request.error;
    }

    const result = await input.createItem(request.data, signal);
    return toSaveEvent(result);
  } catch {
    return { type: 'saveUnconfirmed' };
  }
}

function toSaveEvent<Item, Rejection>(
  result: CreateItemResult<Item, Rejection>
): ListScreenEvent<Item, Rejection> {
  if (result.type === 'created') {
    return { type: 'saved', item: result.item };
  }

  return { type: 'saveRefused', rejection: result.rejection };
}

function mergeItem<Item extends { id: string }>(items: Item[], savedItem: Item): Item[] {
  const alreadySaved = items.some(item => item.id === savedItem.id);

  if (alreadySaved) {
    return items.map(item => (item.id === savedItem.id ? savedItem : item));
  }

  return [...items, savedItem];
}

import { assign, fromPromise, setup } from 'xstate';

import {
  firstMediaButtons,
  type MediaButtons,
  type SaveMediaButtonRequest,
} from '../media-buttons/media-buttons.domain';
import type {
  MediaButtonsApiInterface,
  MediaButtonsScreenContext,
  MediaButtonsScreenEvent,
} from './media-buttons-screen.domain';

export function createMediaButtonsScreenMachine(mediaButtonsApi: MediaButtonsApiInterface) {
  return setup({
    types: {} as { context: MediaButtonsScreenContext; events: MediaButtonsScreenEvent },
    actors: {
      readButtons: fromPromise<MediaButtons>(({ signal }) =>
        mediaButtonsApi.readMediaButtons(signal)
      ),
      saveButton: fromPromise<MediaButtons, SaveMediaButtonRequest>(({ input, signal }) =>
        mediaButtonsApi.saveMediaButton(input, signal)
      ),
    },
  }).createMachine({
    context: { buttons: firstMediaButtons, request: null, hasSaveFailed: false },
    initial: 'loading',
    states: {
      loading: {
        invoke: {
          src: 'readButtons',
          onDone: { target: 'ready', actions: assign({ buttons: ({ event }) => event.output }) },
          onError: 'loadFailed',
        },
      },
      loadFailed: { on: { retried: 'loading' } },
      ready: {
        on: {
          refreshed: 'refreshing',
          chosen: {
            target: 'saving',
            actions: assign({
              request: ({ event: { button, action } }) => ({ button, action }),
              hasSaveFailed: false,
            }),
          },
        },
      },
      refreshing: {
        invoke: {
          src: 'readButtons',
          onDone: { target: 'ready', actions: assign({ buttons: ({ event }) => event.output }) },
          onError: 'ready',
        },
        on: {
          chosen: {
            target: 'saving',
            actions: assign({
              request: ({ event: { button, action } }) => ({ button, action }),
              hasSaveFailed: false,
            }),
          },
        },
      },
      saving: {
        invoke: {
          src: 'saveButton',
          input: ({ context: { request } }) => {
            if (request === null) {
              throw new Error('A save needs a chosen action');
            }

            return request;
          },
          onDone: {
            target: 'ready',
            actions: assign({ buttons: ({ event }) => event.output, request: null }),
          },
          onError: {
            target: 'ready',
            actions: assign({ request: null, hasSaveFailed: true }),
          },
        },
      },
    },
  });
}

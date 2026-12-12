import { assertEvent, assign, setup } from 'xstate';

import type { SaveDayAndTimeRequest } from '../day-and-time/day-and-time.domain';
import { toDayAndTimeDraft } from './day-and-time-draft.helpers';
import {
  createHistoryLoadRequest,
  createSettingsSaveRequest,
} from './day-and-time-requests.helpers';
import type {
  DayAndTimeApiInterface,
  DayAndTimeDraft,
  DayAndTimeScreenMachineTypes,
  DayAndTimeScreenPieceInput,
} from './day-and-time-screen.domain';

export function createDayAndTimeScreenMachine(
  dayAndTimeApi: DayAndTimeApiInterface,
  deviceTimeZone: string
) {
  const draft = toDayAndTimeDraft([], deviceTimeZone);

  return setup({
    types: {} as DayAndTimeScreenMachineTypes,
    actors: {
      loadHistory: createHistoryLoadRequest(dayAndTimeApi),
      saveSettings: createSettingsSaveRequest(dayAndTimeApi),
    },
    guards: { timeZoneMissing: isChosenTimeZoneMissing },
    actions: {
      recordLoadedDraft: assign(toLoadedContents),
      recordTimeZoneError: assign(toTimeZoneErrorContents),
      recordRequest: assign(toRequestContents),
      recordSavedDraft: assign(toSavedContents),
      recordRefusal: assign(toRefusalContents),
      recordSaveUnconfirmed: assign({ saveUnconfirmed: true }),
    },
  }).createMachine({
    context: {
      deviceTimeZone,
      draft,
      timeZoneError: null,
      rejection: null,
      saveUnconfirmed: false,
    },
    initial: 'loading',
    states: {
      loading: {
        invoke: { src: 'loadHistory' },
        on: {
          loaded: { target: 'ready', actions: 'recordLoadedDraft' },
          loadFailed: 'loadFailed',
        },
      },
      loadFailed: { on: { retried: 'loading' } },
      ready: {
        on: {
          chosen: [
            { guard: 'timeZoneMissing', actions: 'recordTimeZoneError' },
            { target: 'saving', actions: 'recordRequest' },
          ],
        },
      },
      saving: {
        invoke: { src: 'saveSettings', input: readRequest },
        on: {
          saved: { target: 'ready', actions: 'recordSavedDraft' },
          saveRefused: { target: 'ready', actions: 'recordRefusal' },
          saveUnconfirmed: { target: 'ready', actions: 'recordSaveUnconfirmed' },
        },
      },
    },
  });
}

function toLoadedContents({ context, event }: DayAndTimeScreenPieceInput) {
  assertEvent(event, 'loaded');
  const draft = toDayAndTimeDraft(event.history, context.deviceTimeZone);
  return { draft };
}

function isChosenTimeZoneMissing({ context, event }: DayAndTimeScreenPieceInput): boolean {
  assertEvent(event, 'chosen');
  const draft = toChosenDraft(context.draft, event.change);
  return draft.timeZone === null;
}

function toTimeZoneErrorContents({ context, event }: DayAndTimeScreenPieceInput) {
  assertEvent(event, 'chosen');
  const draft = toChosenDraft(context.draft, event.change);
  return { draft, timeZoneError: 'Choose a time zone.', rejection: null, saveUnconfirmed: false };
}

function toRequestContents({ context, event }: DayAndTimeScreenPieceInput) {
  assertEvent(event, 'chosen');
  const draft = toChosenDraft(context.draft, event.change);
  return { draft, timeZoneError: null, rejection: null, saveUnconfirmed: false };
}

function toSavedContents({ event }: DayAndTimeScreenPieceInput) {
  assertEvent(event, 'saved');
  const { dayStartsAt, timeZoneMode, timeZone, firstDayOfWeek } = event.version;
  return { draft: { dayStartsAt, timeZoneMode, timeZone, firstDayOfWeek } };
}

function toRefusalContents({ event }: DayAndTimeScreenPieceInput) {
  assertEvent(event, 'saveRefused');
  return { rejection: event.rejection };
}

function readRequest({ context }: DayAndTimeScreenPieceInput): SaveDayAndTimeRequest {
  const { timeZone, ...draft } = context.draft;

  if (timeZone === null) {
    throw new Error('A save needs a chosen time zone');
  }

  return { ...draft, timeZone };
}

function toChosenDraft(draft: DayAndTimeDraft, change: Partial<DayAndTimeDraft>): DayAndTimeDraft {
  return { ...draft, ...change };
}

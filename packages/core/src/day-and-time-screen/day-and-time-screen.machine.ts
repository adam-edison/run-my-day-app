import { assertEvent, assign, fromCallback, setup } from 'xstate';

import type { DayAndTimeVersion, SaveDayAndTimeRequest } from '../day-and-time/day-and-time.domain';
import { toDayAndTimeDraft } from './day-and-time-draft.helpers';
import type {
  DayAndTimeApiInterface,
  DayAndTimeDraft,
  DayAndTimeScreenEvent,
  DayAndTimeScreenMachineTypes,
  DayAndTimeScreenPieceInput,
  SaveDayAndTimeResult,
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
  const { dayStartsAt, timeZone, firstDayOfWeek } = event.version;
  return { draft: { dayStartsAt, timeZone, firstDayOfWeek } };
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

function createHistoryLoadRequest(dayAndTimeApi: DayAndTimeApiInterface) {
  return fromCallback<DayAndTimeScreenEvent>(({ sendBack }) => {
    const controller = new AbortController();
    const answer = attemptHistoryLoad(dayAndTimeApi, controller.signal);
    void answer.then(sendBack);

    return () => controller.abort();
  });
}

async function attemptHistoryLoad(
  dayAndTimeApi: DayAndTimeApiInterface,
  signal: AbortSignal
): Promise<DayAndTimeScreenEvent> {
  try {
    const history = await dayAndTimeApi.listDayAndTimeHistory(signal);
    return toLoadedEvent(history);
  } catch {
    return { type: 'loadFailed' };
  }
}

function toLoadedEvent(history: DayAndTimeVersion[]): DayAndTimeScreenEvent {
  return { type: 'loaded', history };
}

function createSettingsSaveRequest(dayAndTimeApi: DayAndTimeApiInterface) {
  return fromCallback<DayAndTimeScreenEvent, SaveDayAndTimeRequest>(({ input, sendBack }) => {
    const controller = new AbortController();
    const answer = attemptSettingsSave(dayAndTimeApi, input, controller.signal);
    void answer.then(sendBack);

    return () => controller.abort();
  });
}

async function attemptSettingsSave(
  dayAndTimeApi: DayAndTimeApiInterface,
  request: SaveDayAndTimeRequest,
  signal: AbortSignal
): Promise<DayAndTimeScreenEvent> {
  try {
    const result = await dayAndTimeApi.saveDayAndTime(request, signal);
    return toSaveEvent(result);
  } catch {
    return { type: 'saveUnconfirmed' };
  }
}

function toSaveEvent(result: SaveDayAndTimeResult): DayAndTimeScreenEvent {
  if (result.type === 'saved') {
    return { type: 'saved', version: result.version };
  }

  return { type: 'saveRefused', rejection: result.rejection };
}

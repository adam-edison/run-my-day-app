import { assertEvent, assign, setup } from 'xstate';

import type { SaveDayAndTimeRequest } from '../day-and-time/day-and-time.domain';
import { toAutomaticTimeZoneRequests } from './day-and-time-draft.helpers';
import {
  createHistoryLoadRequest,
  createSettingsSaveRequest,
} from './day-and-time-requests.helpers';
import type {
  AutomaticTimeZoneMachineTypes,
  AutomaticTimeZonePieceInput,
  DayAndTimeApiInterface,
} from './day-and-time-screen.domain';

export function createAutomaticTimeZoneMachine(dayAndTimeApi: DayAndTimeApiInterface) {
  return setup({
    types: {} as AutomaticTimeZoneMachineTypes,
    actors: {
      loadHistory: createHistoryLoadRequest(dayAndTimeApi),
      saveSettings: createSettingsSaveRequest(dayAndTimeApi),
    },
    guards: { timeZoneChanged: hasTimeZoneChanged },
    actions: {
      recordDeviceTimeZone: assign(toDeviceTimeZoneContents),
      recordRequest: assign(toRequestContents),
    },
  }).createMachine({
    context: { deviceTimeZone: '', request: null },
    initial: 'idle',
    states: {
      idle: {
        on: { checkRequested: { target: 'checking', actions: 'recordDeviceTimeZone' } },
      },
      checking: {
        invoke: { src: 'loadHistory' },
        on: {
          loaded: [
            { guard: 'timeZoneChanged', target: 'saving', actions: 'recordRequest' },
            { target: 'idle' },
          ],
          loadFailed: 'idle',
        },
      },
      saving: {
        invoke: { src: 'saveSettings', input: readRequest },
        on: { saved: 'idle', saveRefused: 'idle', saveUnconfirmed: 'idle' },
      },
    },
  });
}

function toDeviceTimeZoneContents({ event }: AutomaticTimeZonePieceInput) {
  assertEvent(event, 'checkRequested');
  return { deviceTimeZone: event.deviceTimeZone };
}

function hasTimeZoneChanged({ context, event }: AutomaticTimeZonePieceInput): boolean {
  assertEvent(event, 'loaded');
  const requests = toAutomaticTimeZoneRequests(event.history, context.deviceTimeZone);
  return requests.length > 0;
}

function toRequestContents({ context, event }: AutomaticTimeZonePieceInput) {
  assertEvent(event, 'loaded');
  const [request = null] = toAutomaticTimeZoneRequests(event.history, context.deviceTimeZone);
  return { request };
}

function readRequest({ context }: AutomaticTimeZonePieceInput): SaveDayAndTimeRequest {
  if (context.request === null) {
    throw new Error('A save needs a time zone request');
  }

  return context.request;
}

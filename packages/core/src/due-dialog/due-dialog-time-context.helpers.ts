import { assertEvent } from 'xstate';

import { isClockTime, toClockView, toPartsTime } from './due-clock.helpers';
import type { DueDialogPieceInput } from './due-dialog.domain';
import { toFullTime } from './typed-time.helpers';

export function isTimeDraftClockTime({ context }: DueDialogPieceInput): boolean {
  return isClockTime(context.timeDraft);
}

export function toClockOpenContents({ context }: DueDialogPieceInput) {
  const time = toFullTime(context.timeDraft);
  return { timeDraft: time, clockStartTime: time, clockStartError: context.timeError };
}

export function toRestoredTimeContents({ context }: DueDialogPieceInput) {
  return { timeDraft: context.clockStartTime, timeError: context.clockStartError };
}

export function toTimeContents({ event }: DueDialogPieceInput) {
  assertEvent(event, 'timeChanged');
  return { timeDraft: event.time, timeError: null };
}

export function toFullTimeContents({ context }: DueDialogPieceInput) {
  return { timeDraft: toFullTime(context.timeDraft) };
}

export function toHourContents({ event }: DueDialogPieceInput) {
  assertEvent(event, 'hourChosen');
  return { timeDraft: toPartsTime({ hour: event.hour, minute: 0 }), timeError: null };
}

export function toMinuteContents({ context, event }: DueDialogPieceInput) {
  assertEvent(event, 'minuteChosen');
  const { hour } = toClockView(context.timeDraft);
  return { timeDraft: toPartsTime({ hour, minute: event.minute }), timeError: null };
}

export function toTimeZoneContents({ event }: DueDialogPieceInput) {
  assertEvent(event, 'timeZoneChosen');
  return { timeZone: event.timeZone };
}

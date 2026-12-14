import { Temporal } from 'temporal-polyfill';

import { dueTimeSchema } from '../task/task.domain';
import type {
  ClockView,
  DialPoint,
  DialPointInput,
  DialRadii,
  TimeParts,
} from './due-dialog.domain';

const minutesPerHour = 60;

const dialPositions = 12;

const minutesPerMark = 5;

export const dialMinuteMarks = Array.from(
  { length: dialPositions },
  (_, index) => index * minutesPerMark
);

export const dialHourRings = [
  Array.from({ length: dialPositions }, (_, index) => index),
  Array.from({ length: dialPositions }, (_, index) => index + dialPositions),
];

export function isClockTime(time: string): boolean {
  const trimmed = time.trim();
  return dueTimeSchema.safeParse(trimmed).success;
}

export function toPartsTime(parts: TimeParts): string {
  const time = Temporal.PlainTime.from(parts);
  return time.toString({ smallestUnit: 'minute' });
}

export function toClockView(time: string): ClockView {
  if (!isClockTime(time)) {
    return { hasTime: false, hour: 0, minute: 0, hourText: '--', minuteText: '--' };
  }

  const trimmed = time.trim();
  const { hour, minute } = Temporal.PlainTime.from(trimmed);
  return {
    hasTime: true,
    hour,
    minute,
    hourText: toTwoDigits(hour),
    minuteText: toTwoDigits(minute),
  };
}

export function toTwoDigits(value: number): string {
  return String(value).padStart(2, '0');
}

export function toDialPoint({ index, count, radius }: DialPointInput): DialPoint {
  const angle = (index / count) * 2 * Math.PI;
  return { x: radius * Math.sin(angle), y: -radius * Math.cos(angle) };
}

export function toHourPoint(hour: number, radii: DialRadii): DialPoint {
  const radius = hour < dialPositions ? radii.outer : radii.inner;
  return toDialPoint({ index: hour % dialPositions, count: dialPositions, radius });
}

export function toMinutePoint(minute: number, radius: number): DialPoint {
  return toDialPoint({ index: minute, count: minutesPerHour, radius });
}

export function toDialMinute({ x, y }: DialPoint): number {
  const turn = Math.atan2(x, -y) / (2 * Math.PI);
  const minute = Math.round((turn + 1) * minutesPerHour);
  return minute % minutesPerHour;
}

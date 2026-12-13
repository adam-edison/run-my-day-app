import { Temporal } from 'temporal-polyfill';

import type { DialPoint, DialPointInput, TimeParts } from './repeat.domain';

const minutesPerHour = 60;

const dialPositions = 12;

const minutesPerMark = 5;

const timePattern = /^([01]\d|2[0-3]):([0-5]\d)$/;

export const dialMinuteMarks = Array.from(
  { length: dialPositions },
  (_, index) => index * minutesPerMark
);

export const dialHourRings = [
  Array.from({ length: dialPositions }, (_, index) => index),
  Array.from({ length: dialPositions }, (_, index) => index + dialPositions),
];

export function isClockTime(time: string): boolean {
  return timePattern.test(time);
}

export function toTimeParts(time: string): TimeParts {
  const [hour = 0, minute = 0] = time.split(':').map(Number);
  return { hour, minute };
}

export function toPartsTime(parts: TimeParts): string {
  const time = Temporal.PlainTime.from(parts);
  return time.toString({ smallestUnit: 'minute' });
}

export function toDialPoint({ index, count, radius }: DialPointInput): DialPoint {
  const angle = (index / count) * 2 * Math.PI;
  return { x: radius * Math.sin(angle), y: -radius * Math.cos(angle) };
}

export function toDialMinute({ x, y }: DialPoint): number {
  const turn = Math.atan2(x, -y) / (2 * Math.PI);
  const minute = Math.round((turn + 1) * minutesPerHour);
  return minute % minutesPerHour;
}

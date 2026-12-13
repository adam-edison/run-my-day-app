import { describe, expect, it } from 'vitest';

import {
  dialHourRings,
  dialMinuteMarks,
  isClockTime,
  toDialMinute,
  toDialPoint,
  toPartsTime,
  toTimeParts,
} from '../../src/task/due-clock.helpers';

describe('clock dial times', () => {
  it('reads 17:05 as hour 17 and minute 5, and writes it back', () => {
    const parts = toTimeParts('17:05');

    expect(parts).toEqual({ hour: 17, minute: 5 });
    expect(toPartsTime({ hour: 17, minute: 5 })).toBe('17:05');
  });

  it('accepts 00:00 and 23:59 as clock times, but not an empty, partly typed, or 24:00 time', () => {
    const times = ['00:00', '23:59', '', '17:', '24:00'];

    expect(times.map(time => isClockTime(time))).toEqual([true, true, false, false, false]);
  });

  it('puts hours 00 to 11 on the outer ring and 12 to 23 on the inner ring', () => {
    expect(dialHourRings[0]?.slice(0, 3)).toEqual([0, 1, 2]);
    expect(dialHourRings[1]?.slice(-2)).toEqual([22, 23]);
  });

  it('marks the minutes every 5 minutes from 00 to 55', () => {
    expect(dialMinuteMarks).toEqual([0, 5, 10, 15, 20, 25, 30, 35, 40, 45, 50, 55]);
  });
});

describe('clock dial positions', () => {
  it('places position 0 at the top and position 3 of 12 on the right', () => {
    const top = toDialPoint({ index: 0, count: 12, radius: 100 });
    const right = toDialPoint({ index: 3, count: 12, radius: 100 });

    expect([top.x, top.y]).toEqual([0, -100]);
    expect(right.x).toBeCloseTo(100);
    expect(right.y).toBeCloseTo(0);
  });

  it('reads minute 15 on the right, 30 at the bottom, and 0 at the top', () => {
    const minutes = [
      { x: 100, y: 0 },
      { x: 0, y: 100 },
      { x: 0, y: -100 },
    ].map(point => toDialMinute(point));

    expect(minutes).toEqual([15, 30, 0]);
  });

  it('reads minute 47 and turns a point just left of the top into minute 0', () => {
    const point = toDialPoint({ index: 47, count: 60, radius: 80 });

    expect(toDialMinute(point)).toBe(47);
    expect(toDialMinute({ x: -1, y: -100 })).toBe(0);
  });
});

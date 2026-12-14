import { describe, expect, it } from 'vitest';

import {
  dialHourRings,
  dialMinuteMarks,
  isClockTime,
  toClockView,
  toDialMinute,
  toDialPoint,
  toHourPoint,
  toMinutePoint,
  toPartsTime,
} from '../../src/due-dialog/due-clock.helpers';

describe('clock dial times', () => {
  it('reads 17:05 as hour 17 and minute 5, and writes hour 17 and minute 5 as 17:05', () => {
    const view = toClockView('17:05');

    expect([view.hour, view.minute]).toEqual([17, 5]);
    expect(toPartsTime({ hour: 17, minute: 5 })).toBe('17:05');
  });

  it('accepts 00:00, 23:59, and a spaced 17:15 as clock times, but not an empty, partly typed, or 24:00 time', () => {
    const times = ['00:00', '23:59', ' 17:15 ', '', '17:', '24:00'];

    expect(times.map(time => isClockTime(time))).toEqual([true, true, true, false, false, false]);
  });

  it('shows 07:05 as 07 and 05 on the clock, and an unfinished time as -- and --', () => {
    const views = ['07:05', '7:5'].map(time => toClockView(time));

    expect(views).toEqual([
      { hasTime: true, hour: 7, minute: 5, hourText: '07', minuteText: '05' },
      { hasTime: false, hour: 0, minute: 0, hourText: '--', minuteText: '--' },
    ]);
  });

  it('puts hours 00 to 11 on the outer ring and 12 to 23 on the inner ring', () => {
    expect(dialHourRings).toEqual([
      [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11],
      [12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23],
    ]);
  });

  it('marks the minutes every 5 minutes from 00 to 55', () => {
    expect(dialMinuteMarks).toEqual([0, 5, 10, 15, 20, 25, 30, 35, 40, 45, 50, 55]);
  });
});

describe('clock dial angles', () => {
  it('places position 0 at the top and position 3 of 12 on the right', () => {
    const top = toDialPoint({ index: 0, count: 12, radius: 100 });
    const right = toDialPoint({ index: 3, count: 12, radius: 100 });

    expect([top.x, top.y]).toEqual([0, -100]);
    expect(right.x).toBeCloseTo(100);
    expect(right.y).toBeCloseTo(0);
  });

  it('places position 9 of 12 on the left and position 6 of 12 at the bottom', () => {
    const left = toDialPoint({ index: 9, count: 12, radius: 72 });
    const bottom = toDialPoint({ index: 6, count: 12, radius: 72 });

    expect(left.x).toBeCloseTo(-72);
    expect(left.y).toBeCloseTo(0);
    expect(bottom.x).toBeCloseTo(0);
    expect(bottom.y).toBeCloseTo(72);
  });

  it('reads minute 15 on the right, 30 at the bottom, 45 on the left, and 0 at the top', () => {
    const minutes = [
      { x: 100, y: 0 },
      { x: 0, y: 100 },
      { x: -100, y: 0 },
      { x: 0, y: -100 },
    ].map(point => toDialMinute(point));

    expect(minutes).toEqual([15, 30, 45, 0]);
  });

  it('reads minute 47 and turns a point just left of the top into minute 0', () => {
    const point = toDialPoint({ index: 47, count: 60, radius: 80 });

    expect(toDialMinute(point)).toBe(47);
    expect(toDialMinute({ x: -1, y: -100 })).toBe(0);
  });

  it('puts hour 03 on the right of the outer ring and hour 15 on the right of the inner ring', () => {
    const outer = toHourPoint(3, { outer: 108, inner: 72 });
    const inner = toHourPoint(15, { outer: 108, inner: 72 });

    expect([outer.x, inner.x]).toEqual([108, 72]);
    expect(outer.y).toBeCloseTo(0);
    expect(inner.y).toBeCloseTo(0);
  });

  it('puts minute 30 at the bottom and minute 45 on the left', () => {
    const bottom = toMinutePoint(30, 108);
    const left = toMinutePoint(45, 108);

    expect(bottom.x).toBeCloseTo(0);
    expect(bottom.y).toBeCloseTo(108);
    expect(left.x).toBeCloseTo(-108);
    expect(left.y).toBeCloseTo(0);
  });

  it('reads the same minute at any distance from the center', () => {
    const near = toDialPoint({ index: 22, count: 60, radius: 10 });
    const far = toDialPoint({ index: 22, count: 60, radius: 140 });

    expect([toDialMinute(near), toDialMinute(far)]).toEqual([22, 22]);
  });
});

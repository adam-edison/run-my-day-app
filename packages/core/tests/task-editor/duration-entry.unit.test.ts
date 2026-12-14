import { describe, expect, it } from 'vitest';

import {
  appendDurationDigit,
  deleteDurationDigit,
  formatDurationDigits,
  toDurationDigits,
  toDurationParts,
  toDurationSeconds,
} from '../../src/task-editor/duration-entry.helpers';

describe('duration entry by digits', () => {
  it('fills 1, 2, and 3 from the right as 1 minute 23 seconds', () => {
    const one = appendDurationDigit('', '1');
    const two = appendDurationDigit(one, '2');
    const three = appendDurationDigit(two, '3');

    expect(toDurationParts(three)).toEqual({ hours: 0, minutes: 1, seconds: 23 });
  });

  it('ignores a 0 typed first', () => {
    expect(appendDurationDigit('', '0')).toBe('');
  });

  it('ignores a seventh digit', () => {
    expect(appendDurationDigit('123456', '7')).toBe('123456');
  });

  it('removes the last typed digit on backspace', () => {
    expect(deleteDurationDigit('123')).toBe('12');
  });

  it('reads 1, 3, 0, 0, 0 as 1 hour 30 minutes', () => {
    expect(toDurationSeconds('13000')).toBe(5400);
  });

  it('counts 90 in the seconds as 90 seconds', () => {
    expect(toDurationSeconds('90')).toBe(90);
  });

  it('reads no digits as zero', () => {
    expect(toDurationSeconds('')).toBe(0);
  });

  it('writes a 20-minute estimate as the digits 2, 0, 0, 0', () => {
    expect(toDurationDigits(1200)).toBe('2000');
  });

  it('writes 1 hour 30 minutes 5 seconds as the digits 1, 3, 0, 0, 5', () => {
    expect(toDurationDigits(5405)).toBe('13005');
  });

  it('shows the digits 1, 3, 0 as 00h 01m 30s', () => {
    expect(formatDurationDigits('130')).toBe('00h 01m 30s');
  });

  it('suggests 120h 00m 00s for a 120-hour estimate and reads it back as 120 hours', () => {
    const suggested = toDurationDigits(432_000);

    expect(formatDurationDigits(suggested)).toBe('120h 00m 00s');
    expect(toDurationSeconds(suggested)).toBe(432_000);
  });
});

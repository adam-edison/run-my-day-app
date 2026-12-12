import { describe, expect, it, vi } from 'vitest';

import { loadOrSaveFirstSettings } from '../../src/day-and-time-screen/first-use-settings.helpers';

describe('day and time settings on first use', () => {
  it('saves 4:00, Monday, and the device time zone as its primary identifier when none are saved', async () => {
    const version = {
      effectiveFrom: '2026-12-15T19:00:00.000Z',
      dayStartsAt: '04:00',
      timeZone: 'Asia/Kolkata',
      firstDayOfWeek: 'monday' as const,
    };
    const dayAndTimeApi = {
      listDayAndTimeHistory: vi.fn().mockResolvedValue([]),
      saveDayAndTime: vi.fn().mockResolvedValue({ type: 'saved', version }),
    };
    const { signal } = new AbortController();

    const history = await loadOrSaveFirstSettings({
      dayAndTimeApi,
      deviceTimeZone: 'Asia/Calcutta',
      signal,
    });

    expect(history).toEqual([version]);
    expect(dayAndTimeApi.saveDayAndTime.mock.calls).toEqual([
      [
        {
          dayStartsAt: '04:00',
          timeZone: 'Asia/Kolkata',
          timeZoneMode: 'automatic',
          firstDayOfWeek: 'monday',
        },
        signal,
      ],
    ]);
  });

  it('keeps saved settings and saves nothing', async () => {
    const version = {
      effectiveFrom: '2026-12-01T00:00:00.000Z',
      dayStartsAt: '06:00',
      timeZone: 'America/Los_Angeles',
      firstDayOfWeek: 'sunday' as const,
    };
    const dayAndTimeApi = {
      listDayAndTimeHistory: vi.fn().mockResolvedValue([version]),
      saveDayAndTime: vi.fn(),
    };
    const { signal } = new AbortController();

    const history = await loadOrSaveFirstSettings({
      dayAndTimeApi,
      deviceTimeZone: 'America/New_York',
      signal,
    });

    expect(history).toEqual([version]);
    expect(dayAndTimeApi.saveDayAndTime).not.toHaveBeenCalled();
  });

  it('saves nothing and goes on with no settings when the device time zone is UTC', async () => {
    const dayAndTimeApi = {
      listDayAndTimeHistory: vi.fn().mockResolvedValue([]),
      saveDayAndTime: vi.fn(),
    };
    const { signal } = new AbortController();

    const history = await loadOrSaveFirstSettings({ dayAndTimeApi, deviceTimeZone: 'UTC', signal });

    expect(history).toEqual([]);
    expect(dayAndTimeApi.saveDayAndTime).not.toHaveBeenCalled();
  });
});

import { describe, expect, it, onTestFinished, vi } from 'vitest';
import { createActor } from 'xstate';

import { createAutomaticTimeZoneMachine } from '../../src/day-and-time-screen/automatic-time-zone.machine';
import {
  toAutomaticTimeZoneRequests,
  toDayAndTimeDraft,
} from '../../src/day-and-time-screen/day-and-time-draft.helpers';

describe('automatic time zone', () => {
  it('asks to save the device zone when Automatic is on and the device moved to Pacific', () => {
    const history = [
      {
        effectiveFrom: '2026-12-01T00:00:00.000Z',
        dayStartsAt: '04:00',
        timeZoneMode: 'automatic' as const,
        timeZone: 'America/New_York',
        firstDayOfWeek: 'monday' as const,
      },
    ];

    expect(toAutomaticTimeZoneRequests(history, 'America/Los_Angeles')).toEqual([
      {
        dayStartsAt: '04:00',
        timeZoneMode: 'automatic',
        timeZone: 'America/Los_Angeles',
        firstDayOfWeek: 'monday',
      },
    ]);
  });

  it('saves 4:00, Monday, and Automatic with the device zone when no settings are stored', () => {
    expect(toAutomaticTimeZoneRequests([], 'America/Los_Angeles')).toEqual([
      {
        dayStartsAt: '04:00',
        timeZoneMode: 'automatic',
        timeZone: 'America/Los_Angeles',
        firstDayOfWeek: 'monday',
      },
    ]);
  });

  it('saves UTC for a device that reports UTC, Etc/UTC, GMT, or Etc/GMT', () => {
    const requests = [
      ...toAutomaticTimeZoneRequests([], 'UTC'),
      ...toAutomaticTimeZoneRequests([], 'Etc/UTC'),
      ...toAutomaticTimeZoneRequests([], 'GMT'),
      ...toAutomaticTimeZoneRequests([], 'Etc/GMT'),
    ];

    expect(requests.map(request => request.timeZone)).toEqual(['UTC', 'UTC', 'UTC', 'UTC']);
  });

  it('shows UTC on the settings screen for an Etc/UTC device with no settings', () => {
    expect(toDayAndTimeDraft([], 'Etc/UTC')).toEqual({
      dayStartsAt: '04:00',
      timeZoneMode: 'automatic',
      timeZone: 'UTC',
      firstDayOfWeek: 'monday',
    });
  });

  it('saves UTC in place of Africa/Abidjan when Automatic is on and the device reports UTC', () => {
    const history = [
      {
        effectiveFrom: '2026-12-01T00:00:00.000Z',
        dayStartsAt: '04:00',
        timeZoneMode: 'automatic' as const,
        timeZone: 'Africa/Abidjan',
        firstDayOfWeek: 'monday' as const,
      },
    ];

    expect(toAutomaticTimeZoneRequests(history, 'UTC')).toEqual([
      {
        dayStartsAt: '04:00',
        timeZoneMode: 'automatic',
        timeZone: 'UTC',
        firstDayOfWeek: 'monday',
      },
    ]);
  });

  it('saves nothing when the time zone is fixed, unchanged, or unknown', () => {
    const fixedVersion = {
      effectiveFrom: '2026-12-01T00:00:00.000Z',
      dayStartsAt: '04:00',
      timeZoneMode: 'fixed' as const,
      timeZone: 'America/New_York',
      firstDayOfWeek: 'monday' as const,
    };
    const fixed = [fixedVersion];
    const automatic = [{ ...fixedVersion, timeZoneMode: 'automatic' as const }];

    expect(toAutomaticTimeZoneRequests(fixed, 'America/Los_Angeles')).toEqual([]);
    expect(toAutomaticTimeZoneRequests(automatic, 'America/New_York')).toEqual([]);
    expect(toAutomaticTimeZoneRequests(automatic, 'Etc/GMT+5')).toEqual([]);
    expect(toAutomaticTimeZoneRequests([], 'Etc/GMT+5')).toEqual([]);
  });

  it('saves the device zone as its primary name when the device reports Asia/Calcutta', () => {
    const history = [
      {
        effectiveFrom: '2026-12-01T00:00:00.000Z',
        dayStartsAt: '04:00',
        timeZoneMode: 'automatic' as const,
        timeZone: 'America/New_York',
        firstDayOfWeek: 'monday' as const,
      },
    ];

    const requests = toAutomaticTimeZoneRequests(history, 'Asia/Calcutta');

    expect(requests.map(request => request.timeZone)).toEqual(['Asia/Kolkata']);
  });

  it('loads the settings and saves the new zone when a check finds the device moved', async () => {
    const saved = {
      effectiveFrom: '2026-12-02T00:00:00.000Z',
      dayStartsAt: '04:00',
      timeZoneMode: 'automatic' as const,
      timeZone: 'America/Los_Angeles',
      firstDayOfWeek: 'monday' as const,
    };
    const dayAndTimeApi = {
      listDayAndTimeHistory: vi
        .fn()
        .mockResolvedValue([
          { ...saved, effectiveFrom: '2026-12-01T00:00:00.000Z', timeZone: 'America/New_York' },
        ]),
      saveDayAndTime: vi.fn().mockResolvedValue({ type: 'saved', version: saved }),
    };
    const actor = createActor(createAutomaticTimeZoneMachine(dayAndTimeApi));
    actor.start();
    onTestFinished(() => {
      actor.stop();
    });

    actor.send({ type: 'checkRequested', deviceTimeZone: 'America/Los_Angeles' });

    await vi.waitFor(() => expect(actor.getSnapshot().value).toBe('idle'));
    expect(dayAndTimeApi.saveDayAndTime).toHaveBeenCalledExactlyOnceWith(
      {
        dayStartsAt: '04:00',
        timeZoneMode: 'automatic',
        timeZone: 'America/Los_Angeles',
        firstDayOfWeek: 'monday',
      },
      expect.any(AbortSignal)
    );
  });
});

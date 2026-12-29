import { describe, expect, it } from 'vitest';

import { toBlockSchedule, toScheduleChanges } from '../../src/block-run/block-schedule.helpers';
import { toTestBlock } from '../_fixtures/block/test-block';
import { toEvents, toMoment, toTimedEvent } from '../_fixtures/block-run/timed-events';

const morning = toTestBlock('Morning');
const workout = toTestBlock('Workout');

describe('the block of a calendar event', () => {
  it('is on for "Morning", "morning", and " MORNING ", and not for "Mornings"', () => {
    const titles = ['Morning', 'morning', ' MORNING ', 'Mornings'];

    const names = titles.map(title => {
      const events = toEvents([toTimedEvent('event', title, ['07:00', '08:00'])]);
      const { eventsOnNow } = toBlockSchedule(events, [morning], toMoment('07:00'));
      return eventsOnNow.map(event => event.blockName);
    });

    expect(names).toEqual([['Morning'], ['Morning'], ['Morning'], []]);
  });

  it('is one block when two devices each added a block named "Morning"', () => {
    const accepted = toTestBlock('Morning');
    const refused = toTestBlock('morning');
    const events = toEvents([toTimedEvent('event', 'Morning', ['07:00', '08:00'])]);

    const schedule = toBlockSchedule(events, [accepted, refused], toMoment('07:00'));

    expect(schedule.eventsOnNow.map(({ blockId }) => blockId)).toEqual([accepted.id]);
  });

  it('is on from the start of its event until just before its end', () => {
    const events = toEvents([toTimedEvent('event', 'Morning', ['07:00', '07:10'])]);

    const counts = ['06:59', '07:00', '07:09', '07:10'].map(
      time => toBlockSchedule(events, [morning], toMoment(time)).eventsOnNow.length
    );

    expect(counts).toEqual([0, 1, 1, 0]);
  });

  it('is never started by an all-day event', () => {
    const events = toEvents([
      {
        kind: 'allDay',
        googleEventId: 'event',
        title: 'Morning',
        startDate: '2026-12-28',
        endDate: '2026-12-29',
      },
    ]);

    const schedule = toBlockSchedule(events, [morning], toMoment('12:00'));

    expect(schedule.eventsOnNow).toEqual([]);
    expect(schedule.unmatchedOnNow).toEqual([]);
  });

  it('is missing for "Strech", which is named while its event is on', () => {
    const events = toEvents([toTimedEvent('event', 'Strech', ['10:00', '11:00'])]);

    const named = ['09:59', '10:00', '11:00'].map(time =>
      toBlockSchedule(events, [morning], toMoment(time)).unmatchedOnNow.map(({ title }) => title)
    );

    expect(named).toEqual([[], ['Strech'], []]);
  });

  it('gives the next start of a block, and passes over an event that matches no block', () => {
    const events = toEvents([
      toTimedEvent('first', 'Strech', ['08:00', '09:00']),
      toTimedEvent('second', 'Workout', ['10:00', '11:00']),
    ]);

    const schedule = toBlockSchedule(events, [workout], toMoment('07:00'));

    expect(schedule.nextStartsAt).toBe(toMoment('10:00'));
    expect(schedule.nextChangeAt).toBe(toMoment('08:00'));
  });
});

describe('a change of the calendar', () => {
  it('starts the block of an event that is on, and has no run yet', () => {
    const events = toEvents([toTimedEvent('event', 'Morning', ['07:00', '08:00'])]);
    const now = toMoment('07:20');
    const schedule = toBlockSchedule(events, [morning], now);

    const changes = toScheduleChanges(schedule, [], now);

    expect(changes).toMatchObject([
      { type: 'started', event: { blockName: 'Morning', endsAt: toMoment('08:00') } },
    ]);
  });

  it('starts the later of two overlapping blocks last', () => {
    const events = toEvents([
      toTimedEvent('second', 'Workout', ['07:30', '08:30']),
      toTimedEvent('first', 'Morning', ['07:00', '08:00']),
    ]);
    const now = toMoment('07:40');
    const schedule = toBlockSchedule(events, [morning, workout], now);

    const changes = toScheduleChanges(schedule, [], now);

    expect(changes).toMatchObject([
      { type: 'started', event: { blockName: 'Morning' } },
      { type: 'started', event: { blockName: 'Workout' } },
    ]);
  });

  it('moves the end of the run with the end of its event', () => {
    const events = toEvents([toTimedEvent('event', 'Morning', ['07:00', '08:15'])]);
    const now = toMoment('07:20');
    const run = {
      runId: 'run',
      eventId: 'event',
      blockId: morning.id,
      endsAt: toMoment('08:00'),
      state: 'going' as const,
    };
    const schedule = toBlockSchedule(events, [morning], now);

    const changes = toScheduleChanges(schedule, [run], now);

    expect(changes).toEqual([{ type: 'moved', runId: 'run', endsAt: toMoment('08:15') }]);
  });

  it('ends the run now when its event is deleted', () => {
    const now = toMoment('07:20');
    const run = {
      runId: 'run',
      eventId: 'event',
      blockId: morning.id,
      endsAt: toMoment('08:00'),
      state: 'going' as const,
    };
    const schedule = toBlockSchedule([], [morning], now);

    const changes = toScheduleChanges(schedule, [run], now);

    expect(changes).toEqual([{ type: 'ended', runId: 'run', endedAt: now }]);
  });

  it('ends the run of "Morning" and starts "Workout" when its event is renamed', () => {
    const events = toEvents([toTimedEvent('event', 'Workout', ['07:00', '08:00'])]);
    const now = toMoment('07:20');
    const run = {
      runId: 'run',
      eventId: 'event',
      blockId: morning.id,
      endsAt: toMoment('08:00'),
      state: 'going' as const,
    };
    const schedule = toBlockSchedule(events, [morning, workout], now);

    const changes = toScheduleChanges(schedule, [run], now);

    expect(changes).toMatchObject([
      { type: 'ended', runId: 'run', endedAt: now },
      { type: 'started', event: { blockName: 'Workout' } },
    ]);
  });

  it('ends a run at the end of its event when the app was closed at that time', () => {
    const events = toEvents([toTimedEvent('event', 'Morning', ['07:00', '08:00'])]);
    const now = toMoment('08:25');
    const run = {
      runId: 'run',
      eventId: 'event',
      blockId: morning.id,
      endsAt: toMoment('08:00'),
      state: 'going' as const,
    };
    const schedule = toBlockSchedule(events, [morning], now);

    const changes = toScheduleChanges(schedule, [run], now);

    expect(changes).toEqual([{ type: 'ended', runId: 'run', endedAt: toMoment('08:00') }]);
  });

  it('continues "Workout" when its event moves from 10:00 to 10:30 after the block ended', () => {
    const events = toEvents([toTimedEvent('event', 'Workout', ['09:00', '10:30'])]);
    const now = toMoment('10:05');
    const run = {
      runId: 'run',
      eventId: 'event',
      blockId: workout.id,
      endsAt: toMoment('10:00'),
      state: 'cutOff' as const,
    };
    const schedule = toBlockSchedule(events, [workout], now);

    const changes = toScheduleChanges(schedule, [run], now);

    expect(changes).toEqual([{ type: 'extended', runId: 'run', endsAt: toMoment('10:30') }]);
  });

  it('starts no block again whose list finished before the end of its event', () => {
    const events = toEvents([toTimedEvent('event', 'Morning', ['07:00', '08:00'])]);
    const now = toMoment('07:20');
    const run = {
      runId: 'run',
      eventId: 'event',
      blockId: morning.id,
      endsAt: toMoment('08:00'),
      state: 'finished' as const,
    };
    const schedule = toBlockSchedule(events, [morning], now);

    const changes = toScheduleChanges(schedule, [run], now);

    expect(changes).toEqual([]);
  });
});

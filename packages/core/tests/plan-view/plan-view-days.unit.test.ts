import { describe, expect, it } from 'vitest';

import { toBlockOutlook } from '../../src/block-screen/block-screen';
import { toDayPage } from '../../src/day-timeline/day-timeline';
import { toTestBlock } from '../_fixtures/block/test-block';
import { toEntries } from '../_fixtures/block-run/calendar-day';
import { timed } from '../_fixtures/day-timeline/utc-day';
import {
  openPlanView,
  readPlanDay,
  toDatedTask,
  toPlanMoment,
} from '../_fixtures/plan-view/plan-days';
import { toRoutine } from '../_fixtures/routine-editor/ready-routine-editor';

describe('the days of the plan view', () => {
  it('hides a block that has ended, and tells a day that is over from a day without blocks', () => {
    const events = [timed('Focus', '2026-03-02T07:00', '2026-03-02T08:00')];
    const input = { now: '2026-03-02T09:00', events, blocks: [toTestBlock('Focus')] };

    const [today] = openPlanView(input, 'day').days;
    const [tomorrow] = openPlanView(input, 'day', 1).days;

    expect(today).toMatchObject({ blocks: [], emptyText: 'No more blocks today.' });
    expect(tomorrow).toMatchObject({ blocks: [], emptyText: 'No blocks on this day.' });
  });

  it('shows a block that goes on after the start of the next day on both days', () => {
    const events = [timed('Focus', '2026-03-02T23:00', '2026-03-03T05:00')];
    const input = { now: '2026-03-02T09:00', events, blocks: [toTestBlock('Focus')] };

    const { days } = openPlanView(input, 'week');

    const shown = days.map(({ title, blocks }) => [title, blocks.map(({ time }) => time)]);
    expect(shown.slice(0, 3)).toEqual([
      ['Monday, Mar 2', ['23:00']],
      ['Tuesday, Mar 3', ['23:00']],
      ['Wednesday, Mar 4', []],
    ]);
  });

  it('starts the week on the first day in your settings, without the days before today and after the last day read', () => {
    const version = {
      effectiveFrom: '2026-01-01T00:00:00.000Z',
      dayStartsAt: '04:00',
      timeZoneMode: 'fixed' as const,
      timeZone: 'UTC',
      firstDayOfWeek: 'sunday' as const,
    };
    const input = {
      now: '2026-03-05T09:00',
      events: [],
      daysAhead: 5,
      dayAndTimeHistory: [version],
    };

    const [first, second] = [0, 1].map(move => openPlanView(input, 'week', move));

    expect(first).toMatchObject({ title: 'Week of Mar 1', readUntilText: null });
    expect(first?.days.map(({ date }) => date)).toEqual(['2026-03-05', '2026-03-06', '2026-03-07']);
    expect(second?.days.map(({ date }) => date)).toEqual([
      '2026-03-08',
      '2026-03-09',
      '2026-03-10',
    ]);
    expect(second?.readUntilText).toBe(
      'Your calendar has been read until Tuesday, Mar 10 at 9:00.'
    );
  });

  it('stays on today when the calendar was read last a week ago', () => {
    const input = { now: '2026-03-09T09:00', events: [], daysAhead: 2 };

    const page = openPlanView({ ...input, lastReadAt: '2026-03-02T08:00:00.000Z' }, 'day', 4);

    expect(page).toMatchObject({
      title: 'Monday, Mar 9',
      canMoveBack: false,
      canMoveForward: false,
      readUntilText: 'Your calendar has been read until Wednesday, Mar 4 at 8:00.',
    });
  });
});

describe('the "over by" number of one block', () => {
  it('is the same in the plan view, for the block, and on the whole day, after the work of an earlier block', () => {
    const vacuum = toDatedTask('Vacuum', 15, '2026-03-02');
    const dust = toDatedTask('Dust', 25, '2026-03-02');
    const home = toRoutine('Home', [vacuum, dust]);
    const late = toTestBlock('Late', { entries: toEntries([home]) });
    const events = [
      timed('Early', '2026-03-02T09:00', '2026-03-02T09:15'),
      timed('Late', '2026-03-03T09:00', '2026-03-03T09:15'),
    ];
    const input = {
      now: '2026-03-02T06:00',
      events,
      blocks: [toTestBlock('Early', { entries: toEntries([home]) }), late],
      routines: [home],
      tasks: [vacuum, dust],
    };
    const moment = toPlanMoment(input);

    const [planRow] = readPlanDay(input, 1);
    const outlook = toBlockOutlook(late, moment);
    const day = toDayPage({
      ...moment,
      isRunGoing: false,
      dayRead: { date: '2026-03-03', events: events.slice(1), hasFailed: false },
      daysFromToday: 1,
    });

    expect(planRow).toBe('9:00 Late | 15 min of 15 min | over by 10');
    expect(outlook.overMinutes).toBe(10);
    expect(day.rows.map(({ title, detail }) => [title, detail])).toEqual([
      ['Late', 'over by 10 min'],
    ]);
  });
});

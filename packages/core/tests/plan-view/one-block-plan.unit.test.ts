import { describe, expect, it } from 'vitest';

import { toTestBlock } from '../_fixtures/block/test-block';
import { toEntries, toViewOf } from '../_fixtures/block-run/calendar-day';
import { timed } from '../_fixtures/day-timeline/utc-day';
import {
  openBlockMonth,
  openBlockPlan,
  readBlockDay,
  readBlockWeek,
  toErrandsExample,
} from '../_fixtures/plan-view/one-block-plan';
import { toRoutine, toTask } from '../_fixtures/routine-editor/ready-routine-editor';

describe('the examples of the plan of one block', () => {
  it('shows "Errands" from Mar 2 to Mar 8, full on Monday, twice on Thursday, and without work on Saturday', () => {
    const { errands, input } = toErrandsExample();

    const page = openBlockPlan(input, errands);

    expect(page).toMatchObject({
      title: 'Mar 2 2026 to Mar 8 2026',
      canMoveBack: false,
      canMoveForward: true,
      readUntilText: null,
    });
    expect(readBlockWeek(page)).toEqual([
      'Today 2 | 10:00 | 20 min of 20 min',
      '- Buy stamps, 17 min',
      '- Return the book, 3 min of 15 min',
      'Tue 3 | Not on this day',
      'Wed 4 | 10:00 | 12 min of 20 min',
      '- Return the book, 12 min',
      'Thu 5 | 10:00 | 5 min of 20 min',
      '- Water the plants, 5 min',
      'Thu 5 | 16:00 | 0 min of 20 min',
      'Fri 6 | Not on this day',
      'Sat 7 | 10:00 | 0 min of 20 min',
      'Sun 8 | Not on this day',
    ]);
  });

  it('shows all the work of "Morning" on Thursday, and says that "Calls routine" does not fit', () => {
    const stretch = toTask('Stretch', 1200);
    const stretching = toRoutine('Stretch routine', [stretch]);
    const work = toViewOf('Work', ['Prep slides']);
    const bank = toTask('Call the bank', 900);
    const calling = toRoutine('Calls routine', [bank]);
    const morning = toTestBlock('Morning', { entries: toEntries([stretching, work, calling]) });
    const input = {
      now: '2026-03-05T06:00',
      daysAhead: 2,
      events: [
        timed('Morning', '2026-03-05T07:00', '2026-03-05T08:00'),
        timed('Morning', '2026-03-06T07:00', '2026-03-06T08:00'),
      ],
      blocks: [morning],
      routines: [stretching, calling],
      taskViews: [work],
      tasks: [stretch, toTask('Prep slides', 2400), bank],
    };

    expect(readBlockWeek(openBlockPlan(input, morning)).slice(0, 6)).toEqual([
      'Today 5 | 7:00 | 1 h 15 min of 1 h | over by 15',
      '- Stretch routine, 20 min',
      '- Prep slides, 40 min',
      '- Calls routine, 15 min, does not fit',
      'Fri 6 | 7:00 | 15 min of 1 h',
      '- Calls routine, 15 min',
    ]);
    const { chosen, cells } = openBlockMonth(input, morning);
    expect(chosen.title).toBe('Thursday, Mar 5 · 1 h 15 min');
    expect(cells.find(({ id }) => id === '2026-03-05')).toMatchObject({
      label: 'Thursday, Mar 5, 1 h 15 min, overbooked',
      timeTone: 'over',
    });
  });

  it('shows the time of each day of "Errands" in Month, and lets you choose the days up to Mar 16', () => {
    const { errands, input } = toErrandsExample();

    const { page, cells, openCells } = openBlockMonth(input, errands);

    expect(page).toMatchObject({
      title: 'Mar 2 2026 to Apr 5 2026',
      canMoveForward: false,
      readUntilText: 'Your calendar has been read until Monday, Mar 16 at 8:00.',
    });
    expect(
      cells
        .filter(({ timeText }) => timeText !== null)
        .map(({ id, timeText, timeTone }) => [id, timeText, timeTone])
    ).toEqual([
      ['2026-03-02', '20 m', 'plain'],
      ['2026-03-04', '12 m', 'plain'],
      ['2026-03-05', '5 m', 'plain'],
      ['2026-03-07', '0 m', 'plain'],
    ]);
    expect(openCells.map(({ id }) => id).at(0)).toBe('2026-03-02');
    expect(openCells.map(({ id }) => id).at(-1)).toBe('2026-03-16');
    expect(cells).toHaveLength(35);
  });
});

describe('the days of the plan of one block', () => {
  it('shows the starts and the total of the day that you choose in Month, and today first', () => {
    const { errands, input } = toErrandsExample();

    const first = openBlockMonth(input, errands).chosen;
    const thursday = openBlockMonth(input, errands, { chosenDay: '2026-03-05' }).chosen;
    const tuesday = openBlockMonth(input, errands, { chosenDay: '2026-03-03' }).chosen;
    const afterReadEnd = openBlockMonth(input, errands, { chosenDay: '2026-03-17' }).chosen;

    expect(first.title).toBe('Monday, Mar 2 · 20 min');
    expect(thursday.title).toBe('Thursday, Mar 5 · 5 min');
    expect(readBlockDay(thursday)).toEqual([
      'Thu 5 | 10:00 | 5 min of 20 min',
      '- Water the plants, 5 min',
      'Thu 5 | 16:00 | 0 min of 20 min',
    ]);
    expect(tuesday.title).toBe('Tuesday, Mar 3');
    expect(readBlockDay(tuesday)).toEqual(['Tue 3 | Not on this day']);
    expect(afterReadEnd.title).toBe('Monday, Mar 2 · 20 min');
  });

  it('says what each day of Month has in the label of its cell', () => {
    const { errands, input } = toErrandsExample();

    const { cells } = openBlockMonth({ ...input, now: '2026-03-04T12:00' }, errands);
    const labels = cells.map(({ label }) => label);

    expect(labels.slice(1, 6)).toEqual([
      'Tuesday, Mar 3',
      'Wednesday, Mar 4, ended',
      'Thursday, Mar 5, 37 min',
      'Friday, Mar 6, not on this day',
      'Saturday, Mar 7, 0 min',
    ]);
    expect(labels.at(-1)).toBe('Sunday, Apr 5');
  });

  it('says "Ended" only for today, after the last start of the block has ended', () => {
    const focus = toTestBlock('Focus');
    const events = [
      timed('Focus', '2026-03-02T07:00', '2026-03-02T08:00'),
      timed('Lunch', '2026-03-02T12:00', '2026-03-02T13:00'),
    ];
    const lunch = toTestBlock('Lunch');
    const input = { now: '2026-03-02T09:00', events, blocks: [focus, lunch], daysAhead: 2 };

    expect(readBlockWeek(openBlockPlan(input, focus))).toEqual([
      'Today 2 | Ended',
      'Tue 3 | Not on this day',
      'Wed 4 | Not on this day',
    ]);
  });

  it('shows no start of an archived block', () => {
    const focus = toTestBlock('Focus', { isArchived: true });
    const events = [timed('Focus', '2026-03-02T10:00', '2026-03-02T11:00')];
    const input = { now: '2026-03-02T09:00', events, blocks: [focus], daysAhead: 2 };

    expect(readBlockWeek(openBlockPlan(input, focus))).toEqual([
      'Today 2 | Not on this day',
      'Tue 3 | Not on this day',
      'Wed 4 | Not on this day',
    ]);
  });

  it('shows a block that goes on after the start of the next day on both days', () => {
    const focus = toTestBlock('Focus');
    const events = [timed('Focus', '2026-03-02T23:00', '2026-03-03T05:00')];
    const input = { now: '2026-03-02T09:00', events, blocks: [focus], daysAhead: 2 };

    expect(readBlockWeek(openBlockPlan(input, focus))).toEqual([
      'Today 2 | 23:00 | 0 min of 6 h',
      'Tue 3 | 23:00 | 0 min of 6 h',
      'Wed 4 | Not on this day',
    ]);
  });
});

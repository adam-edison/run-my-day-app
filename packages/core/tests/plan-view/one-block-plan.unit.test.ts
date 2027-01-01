import { describe, expect, it } from 'vitest';

import { toTestBlock } from '../_fixtures/block/test-block';
import { toEntries, toViewOf } from '../_fixtures/block-run/calendar-day';
import { timed } from '../_fixtures/day-timeline/utc-day';
import {
  openBlockMonth,
  openBlockPlan,
  readBlockPlan,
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
    expect(readBlockPlan(page)).toEqual([
      'Today, Mar 2 | 10:00',
      '- Buy stamps, 17 min',
      '- Return the book, 15 min',
      'Wed, Mar 4 | 10:00',
      '- Return the book, 12 min',
      'Thu, Mar 5 | 10:00',
      '- Water the plants, 5 min',
      'Thu, Mar 5 | 16:00 | nothing to do',
      'Sat, Mar 7 | 10:00 | nothing to do',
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

    expect(readBlockPlan(openBlockPlan(input, morning))).toEqual([
      'Today, Mar 5 | 7:00 | over by 15',
      '- Stretch routine, 20 min',
      '- Prep slides, 40 min',
      '- Calls routine, does not fit',
      'Fri, Mar 6 | 7:00',
      '- Calls routine, 15 min',
    ]);
    const { cells } = openBlockMonth(input, morning);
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
  it('shows the starts of the day that you choose in Month, and today first', () => {
    const { errands, input } = toErrandsExample();

    const first = openBlockMonth(input, errands).plan;
    const thursday = openBlockMonth(input, errands, { chosenDay: '2026-03-05' }).plan;
    const tuesday = openBlockMonth(input, errands, { chosenDay: '2026-03-03' }).plan;
    const afterReadEnd = openBlockMonth(input, errands, { chosenDay: '2026-03-17' }).plan;

    expect(first).toEqual([
      'Today, Mar 2 | 10:00',
      '- Buy stamps, 17 min',
      '- Return the book, 15 min',
    ]);
    expect(thursday).toEqual([
      'Thu, Mar 5 | 10:00',
      '- Water the plants, 5 min',
      'Thu, Mar 5 | 16:00 | nothing to do',
    ]);
    expect(tuesday).toEqual(['Tue, Mar 3 | not on this day']);
    expect(afterReadEnd).toEqual(first);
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

  it('says "ended" only for today in Month, after the last start of the block has ended', () => {
    const focus = toTestBlock('Focus');
    const events = [
      timed('Focus', '2026-03-02T07:00', '2026-03-02T08:00'),
      timed('Lunch', '2026-03-02T12:00', '2026-03-02T13:00'),
    ];
    const lunch = toTestBlock('Lunch');
    const input = { now: '2026-03-02T09:00', events, blocks: [focus, lunch], daysAhead: 2 };

    expect(openBlockMonth(input, focus).plan).toEqual(['Today, Mar 2 | ended']);
    expect(openBlockMonth(input, focus, { chosenDay: '2026-03-03' }).plan).toEqual([
      'Tue, Mar 3 | not on this day',
    ]);
    expect(readBlockPlan(openBlockPlan(input, focus))).toEqual([]);
  });

  it('shows no start of an archived block', () => {
    const focus = toTestBlock('Focus', { isArchived: true });
    const events = [timed('Focus', '2026-03-02T10:00', '2026-03-02T11:00')];
    const input = { now: '2026-03-02T09:00', events, blocks: [focus], daysAhead: 2 };

    expect(readBlockPlan(openBlockPlan(input, focus))).toEqual([]);
  });

  it('shows a block that goes on after the start of the next day on both days', () => {
    const focus = toTestBlock('Focus');
    const events = [timed('Focus', '2026-03-02T23:00', '2026-03-03T05:00')];
    const input = { now: '2026-03-02T09:00', events, blocks: [focus], daysAhead: 2 };

    expect(readBlockPlan(openBlockPlan(input, focus))).toEqual([
      'Today, Mar 2 | 23:00 | nothing to do',
      'Tue, Mar 3 | 23:00 | nothing to do',
    ]);
  });
});

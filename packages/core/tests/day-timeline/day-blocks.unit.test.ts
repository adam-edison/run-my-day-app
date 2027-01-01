import { describe, expect, it } from 'vitest';

import { toTestBlock } from '../_fixtures/block/test-block';
import { toEntries } from '../_fixtures/block-run/calendar-day';
import { readDayPage, readHomeDay, timed } from '../_fixtures/day-timeline/utc-day';
import { toRoutine, toTask } from '../_fixtures/routine-editor/ready-routine-editor';
import { toTestView } from '../_fixtures/task-view/test-view';

const everything = toTestView('Everything');
const anyTask = [{ id: '7d2bb3d7-0f1c-4b4c-9d8d-1d7f7a0c2f11', taskViewId: everything.id }];

describe('the blocks of the whole day', () => {
  it('says that a block with 45 minutes of work is over by 15 min in an event of 30 minutes', () => {
    const write = toTask('Write', 2700);
    const writing = toRoutine('Writing', [write]);
    const deepWork = toTestBlock('Deep work', { entries: toEntries([writing]) });

    const { rows } = readDayPage({
      now: '2026-12-23T08:00',
      events: [timed('deep work', '2026-12-23T14:00', '2026-12-23T14:30')],
      blocks: [deepWork],
      routines: [writing],
      tasks: [write],
    });

    expect(rows[1]).toMatchObject({
      title: 'deep work',
      detail: 'over by 15 min',
      isOver: true,
      blockId: deepWork.id,
    });
  });

  it('shows the length of a block whose work fits, and "done" after an overbooked block', () => {
    const deepWork = toTestBlock('Deep work', { entries: anyTask });

    const { rows } = readDayPage({
      now: '2026-12-23T08:00',
      events: [
        timed('Deep work', '2026-12-23T07:00', '2026-12-23T07:30'),
        timed('Deep work', '2026-12-23T14:00', '2026-12-23T15:00'),
      ],
      blocks: [deepWork],
      taskViews: [everything],
      tasks: [toTask('Write', 2700)],
    });

    expect(rows.map(({ title, detail, isOver }) => [title, detail, isOver])).toEqual([
      ['Deep work', 'done', false],
      ['Free time', '6 h 30 min', false],
      ['Deep work', '1 h', false],
    ]);
  });

  it('gives no block to an event with another title', () => {
    const { rows } = readDayPage({
      now: '2026-12-23T08:00',
      events: [timed('Dentist', '2026-12-23T14:00', '2026-12-23T14:30')],
      blocks: [toTestBlock('Deep work')],
    });

    expect(rows.map(({ title, blockId }) => [title, blockId])).toEqual([
      ['Free time', null],
      ['Dentist', null],
    ]);
  });
});

describe('the next block on Home', () => {
  it('is the block with the title of the next event', () => {
    const housework = toTestBlock('Housework');

    const { next } = readHomeDay({
      now: '2026-12-23T08:00',
      events: [timed('Housework', '2026-12-23T10:00', '2026-12-23T11:30')],
      blocks: [housework],
    });

    expect(next).toEqual({ title: 'Housework', time: '10:00', blockId: housework.id });
  });
});

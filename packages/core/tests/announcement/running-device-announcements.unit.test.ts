import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { BackgroundListener } from '../_fixtures/announcement/background-listener';
import { toTestBlock } from '../_fixtures/block/test-block';
import { emptyLists } from '../_fixtures/block-run/block-apis';
import { toCalendarRead, toEntries } from '../_fixtures/block-run/calendar-day';
import { toRoutine } from '../_fixtures/routine-editor/ready-routine-editor';
import { playUntil, toStepTask, toWashingTask } from '../_fixtures/routine-run/background-run';
import { openPhoneAndLaptop } from '../_fixtures/routine-run/devices';

beforeEach(() => {
  vi.useFakeTimers({ now: new Date('2026-12-16T09:00:00.000Z') });
});

afterEach(() => {
  vi.useRealTimers();
});

describe('what the phone and the laptop say when a run moves', () => {
  it('says the steps only on the phone while the phone runs them', async () => {
    const { phone, laptop } = openPhoneAndLaptop({
      Housework: [toStepTask('Vacuum', [['Vacuum', 10]])],
    });
    const onPhone = new BackgroundListener(phone.actor);
    const onLaptop = new BackgroundListener(laptop.actor);

    phone.start('Housework');
    await playUntil('09:11');

    expect(onPhone.readHeard()).toEqual([
      '09:00:00 Housework',
      '09:00:01 Vacuum',
      '09:10:00 Housework complete',
    ]);
    expect(onLaptop.readHeard()).toEqual([]);
  });

  it('says on the laptop only what starts after "Run here", and nothing more on the phone', async () => {
    const { phone, laptop } = openPhoneAndLaptop({
      Housework: [
        toWashingTask(),
        toStepTask('Tidy', [
          ['Vacuum', 40],
          ['Dust', 10],
        ]),
      ],
    });
    const onPhone = new BackgroundListener(phone.actor);
    const onLaptop = new BackgroundListener(laptop.actor);
    phone.start('Housework');
    await playUntil('09:10');
    laptop.runHere('Housework');
    await playUntil('09:11');
    const onLaptopAfterMove = onLaptop.readHeard();

    await playUntil('09:56');

    expect(onLaptopAfterMove).toEqual([]);
    expect(onLaptop.readHeard()).toEqual([
      '09:45:00 Dust',
      '09:55:00 Resuming Laundry',
      '09:55:01 Load dryer',
    ]);
    expect(onPhone.readHeard()).toEqual([
      '09:00:00 Housework',
      '09:00:01 Load washer',
      '09:05:00 Wash',
      '09:05:01 Vacuum',
    ]);
  });

  it('says a block, an empty block, and the free time on the phone that ran last, and nothing on the laptop', async () => {
    const vacuum = toStepTask('Vacuum', [['Vacuum', 10]]);
    const routine = toRoutine('Housework routine', [vacuum]);
    const { phone, laptop } = openPhoneAndLaptop(
      { Stretch: [toStepTask('Hamstrings', [['Hamstrings', 5]])] },
      {
        ...emptyLists,
        tasks: [vacuum],
        routines: [routine],
        blocks: [
          toTestBlock('Housework', { entries: toEntries([routine]), announcesWarning: false }),
          toTestBlock('Rest'),
        ],
        calendarRead: toCalendarRead([
          {
            kind: 'timed',
            googleEventId: 'housework',
            title: 'Housework',
            startsAt: '2026-12-16T09:10:00.000Z',
            endsAt: '2026-12-16T09:40:00.000Z',
          },
          {
            kind: 'timed',
            googleEventId: 'rest',
            title: 'Rest',
            startsAt: '2026-12-16T10:00:00.000Z',
            endsAt: '2026-12-16T10:30:00.000Z',
          },
        ]),
      }
    );
    phone.start('Stretch');
    await playUntil('09:01');
    const onPhone = new BackgroundListener(phone.actor, true);
    const onLaptop = new BackgroundListener(laptop.actor, true);

    await playUntil('10:01');

    expect(onPhone.readHeard()).toEqual([
      '09:05:00 Stretch complete',
      '09:05:01 Free time until 04:10, then Housework',
      '09:10:00 Housework',
      '09:10:01 Housework routine',
      '09:10:03 Vacuum',
      '09:20:00 Housework ended',
      '09:20:01 Housework routine complete',
      '09:20:03 Free time until 05:00, then Rest',
      '10:00:00 Rest',
      '10:00:01 Free time for the rest of the day',
    ]);
    expect(onLaptop.readHeard()).toEqual([]);
  });

  it('says the start of Stretch on the laptop when it starts there, and stops the sentence on the phone', async () => {
    const { phone, laptop } = openPhoneAndLaptop({
      Housework: [toStepTask('Vacuum', [['Vacuum', 60]])],
      Stretch: [toStepTask('Hamstrings', [['Hamstrings', 5]])],
    });
    const onPhone = new BackgroundListener(phone.actor);
    const onLaptop = new BackgroundListener(laptop.actor);
    phone.start('Housework');
    await vi.advanceTimersByTimeAsync(500);

    laptop.start('Stretch');
    await vi.advanceTimersByTimeAsync(100);
    const plannedOnPhone = onPhone.readPlanned();
    await playUntil('09:04');

    expect(plannedOnPhone).toEqual([]);
    expect(onLaptop.readHeard()).toEqual(['09:00:00 Stretch', '09:00:02 Hamstrings']);
  });
});

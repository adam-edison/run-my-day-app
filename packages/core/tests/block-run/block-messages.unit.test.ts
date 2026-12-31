import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { toTestBlock } from '../_fixtures/block/test-block';
import { CalendarDay, toCalendarRead, toEntries } from '../_fixtures/block-run/calendar-day';
import { toTimedEvent } from '../_fixtures/block-run/timed-events';
import { toRoutine, toTask } from '../_fixtures/routine-editor/ready-routine-editor';
import { waitingForDone } from '../_fixtures/routine-run/routine-run';

beforeEach(() => {
  vi.useFakeTimers();
});

afterEach(() => {
  vi.useRealTimers();
});

describe('the messages of a block', () => {
  it('stops saying that "Morning" is overbooked after its first step is done', async () => {
    const tasks = [toTask('Shower', 600), toTask('Dress', 600), toTask('Eat', 1500)];
    const routine = toRoutine('Morning routine', tasks);
    const day = new CalendarDay({
      tasks,
      routines: [routine],
      blocks: [toTestBlock('Morning', { entries: toEntries([routine]) })],
      calendarRead: toCalendarRead([toTimedEvent('event', 'Morning', ['07:00', '07:30'])]),
    });
    await day.openAt('07:00');
    await day.playUntil('07:09');
    const duringShower = day.message;

    await day.playUntil('07:10');

    expect(duringShower).toMatchObject({ type: 'overbooked', overMinutes: 15 });
    expect(day.now).toBe('Morning: Dress, running');
    expect(day.message).toBeNull();
    day.close();
  });

  it('stops saying that "Morning" is overbooked when it ends during its first step', async () => {
    const tasks = [waitingForDone(toTask('Shower', 2700))];
    const routine = toRoutine('Morning routine', tasks);
    const day = new CalendarDay({
      tasks,
      routines: [routine],
      blocks: [toTestBlock('Morning', { entries: toEntries([routine]) })],
      calendarRead: toCalendarRead([toTimedEvent('event', 'Morning', ['07:00', '07:30'])]),
    });
    await day.openAt('07:00');
    const duringShower = day.message;

    await day.playUntil('07:30');

    expect(duringShower).toMatchObject({ type: 'overbooked', overMinutes: 15 });
    expect(day.now).toBe('nothing runs');
    expect(day.message).toBeNull();
    day.close();
  });

  it('stops saying that "Strech" matches no block when its event ends', async () => {
    const day = new CalendarDay({
      blocks: [toTestBlock('Stretch')],
      calendarRead: toCalendarRead([toTimedEvent('event', 'Strech', ['10:00', '10:10'])]),
    });
    await day.openAt('09:59');
    await day.playUntil('10:09');
    const duringEvent = day.message;

    await day.playUntil('10:10');

    expect(duringEvent).toMatchObject({ type: 'unmatched', title: 'Strech' });
    expect(day.message).toBeNull();
    day.close();
  });

  it('shows the message of "Strech" over the one of "Morning", which shows again after a close', async () => {
    const tasks = [waitingForDone(toTask('Shower', 2700))];
    const routine = toRoutine('Morning routine', tasks);
    const events = [
      toTimedEvent('morning', 'Morning', ['07:00', '07:30']),
      toTimedEvent('strech', 'Strech', ['07:10', '07:20']),
    ];
    const day = new CalendarDay({
      tasks,
      routines: [routine],
      blocks: [toTestBlock('Morning', { entries: toEntries([routine]) })],
      calendarRead: toCalendarRead(events),
    });
    await day.openAt('07:00');
    const first = day.message;
    await day.playUntil('07:10');
    const second = day.message;

    await day.send({ type: 'messageClosed' });

    expect(first).toMatchObject({ type: 'overbooked', name: 'Morning' });
    expect(second).toMatchObject({ type: 'unmatched', title: 'Strech' });
    expect(day.message).toMatchObject({ type: 'overbooked', name: 'Morning' });
    day.close();
  });
});

import { screen, userEvent, within } from '@testing-library/react-native';

import { toBlock } from '../../_fixtures/block/block-pages';
import { timed } from '../../_fixtures/day-timeline/day-pages';
import { openSchedule, readScheduleRows } from '../../_fixtures/plan-view/schedule-page';
import { toRoutine, toTask } from '../../_fixtures/routine/routine-editor';
import { toTaskView } from '../../_fixtures/task-view/task-view';

const everything = { id: 'every-task', taskViewId: 'everything' };

describe('the Schedule page', () => {
  it('opens from the Plan tabs on today, with "Day" chosen', async () => {
    const user = userEvent.setup();
    await openSchedule({}, '/blocks');

    await user.press(await screen.findByRole('tab', { name: 'Schedule' }));

    expect(await screen.findByRole('heading', { name: 'Monday, Dec 28' })).toBeOnTheScreen();
    expect(screen).toHavePathname('/schedule');
    expect(screen.getByRole('radio', { name: 'Day' })).toBeChecked();
  });

  it('lists the blocks of today with the work that fits in each', async () => {
    const stretch = toTask('stretch', 'Stretch', [20]);
    const stretching = toRoutine('stretching', 'Stretching', [stretch]);

    await openSchedule({
      blocks: [
        toBlock('Morning', { entries: [{ id: 'a', routineId: 'stretching' }] }),
        toBlock('Focus', { entries: [everything] }),
      ],
      routines: [stretching],
      taskViews: [toTaskView('everything', 'Everything')],
      tasks: [stretch, toTask('write', 'Write', [45])],
      events: [
        timed('Morning', '2026-12-28T07:00', '2026-12-28T08:00'),
        timed('Focus', '2026-12-28T09:00', '2026-12-28T09:30'),
      ],
    });

    await screen.findByRole('link', { name: /Morning/ });
    expect(readScheduleRows('Monday, Dec 28')).toEqual([
      '7:00, Morning, 20 min of 1 h',
      'Stretching, 20 min',
      '9:00, Focus, 30 min of 30 min',
      'Write, 30 min of 45 min',
    ]);
  });

  it('opens a block, and comes back with "Back to the schedule"', async () => {
    const user = userEvent.setup();
    const morning = toBlock('Morning');
    const events = [timed('Morning', '2026-12-28T07:00', '2026-12-28T08:00')];
    await openSchedule({ blocks: [morning], events });

    await user.press(await screen.findByRole('link', { name: /Morning/ }));
    expect(screen).toHavePathname(`/blocks/${morning.id}`);
    await user.press(await screen.findByRole('button', { name: 'Back to the schedule' }));

    expect(screen).toHavePathname('/schedule');
  });

  it('marks the block that is on now', async () => {
    await openSchedule({
      now: '2026-12-28T09:20',
      blocks: [toBlock('Housework')],
      events: [timed('Housework', '2026-12-28T09:00', '2026-12-28T10:00')],
    });

    expect(
      await screen.findByRole('link', { name: '9:00, Housework, now, 0 min of 1 h' })
    ).toBeOnTheScreen();
  });

  it('shows each day of the week under its name, without the tasks', async () => {
    const user = userEvent.setup();
    await openSchedule({
      blocks: [toBlock('Focus', { entries: [everything] })],
      taskViews: [toTaskView('everything', 'Everything')],
      tasks: [toTask('write', 'Write', [10])],
      events: [timed('Focus', '2026-12-29T09:00', '2026-12-29T09:30')],
    });

    await user.press(await screen.findByRole('radio', { name: 'Week' }));

    const list = within(screen.getByLabelText('Week of Dec 28'));
    expect(list.getAllByRole('heading')).toHaveLength(3);
    expect(list.getByRole('heading', { name: 'Tuesday, Dec 29' })).toBeOnTheScreen();
    expect(list.getAllByText('No blocks on this day.')).toHaveLength(2);
    expect(readScheduleRows('Week of Dec 28')).toEqual(['9:00, Focus, 10 min of 30 min']);
  });

  it('goes forward to the last day that was read, and back to today', async () => {
    const user = userEvent.setup();
    await openSchedule({ daysAhead: 2 });
    const readUntil = 'Your calendar has been read until Wednesday, Dec 30 at 6:00.';

    expect(await screen.findByRole('button', { name: 'Previous day' })).toBeDisabled();
    expect(screen.queryByText(readUntil)).toBeNull();
    await user.press(screen.getByRole('button', { name: 'Next day' }));
    await user.press(screen.getByRole('button', { name: 'Next day' }));

    expect(screen.getByRole('heading', { name: 'Wednesday, Dec 30' })).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: 'Next day' })).toBeDisabled();
    expect(screen.getByText(readUntil)).toBeOnTheScreen();
    await user.press(screen.getByRole('button', { name: 'Previous day' }));
    await user.press(screen.getByRole('button', { name: 'Previous day' }));
    expect(screen.getByRole('heading', { name: 'Monday, Dec 28' })).toBeOnTheScreen();
  });

  it('goes back to today when you choose "Day" in the last week', async () => {
    const user = userEvent.setup();
    await openSchedule({ daysAhead: 8 });

    await user.press(await screen.findByRole('radio', { name: 'Week' }));
    await user.press(screen.getByRole('button', { name: 'Next week' }));
    expect(screen.getByRole('heading', { name: 'Week of Jan 4' })).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: 'Next week' })).toBeDisabled();
    await user.press(screen.getByRole('radio', { name: 'Day' }));

    expect(screen.getByRole('heading', { name: 'Monday, Dec 28' })).toBeOnTheScreen();
  });

  it('tells a day whose blocks are over from a day without blocks', async () => {
    const user = userEvent.setup();
    await openSchedule({
      now: '2026-12-28T09:00',
      blocks: [toBlock('Morning')],
      events: [timed('Morning', '2026-12-28T07:00', '2026-12-28T08:00')],
    });

    expect(await screen.findByText('No more blocks today.')).toBeOnTheScreen();
    await user.press(screen.getByRole('button', { name: 'Next day' }));

    expect(screen.getByText('No blocks on this day.')).toBeOnTheScreen();
  });
});

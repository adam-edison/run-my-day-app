import { act, screen, userEvent } from '@testing-library/react-native';

import { toBlock } from '../../_fixtures/block/block-pages';
import { timed } from '../../_fixtures/day-timeline/day-pages';
import { openSchedule, readScheduleRows } from '../../_fixtures/plan-view/schedule-page';
import { toTask } from '../../_fixtures/routine/routine-editor';
import { toTaskView } from '../../_fixtures/task-view/task-view';

const title = 'Blocks with too much work';
const entries = [{ id: 'every-task', taskViewId: 'everything' }];
const taskViews = [toTaskView('everything', 'Everything')];

describe('"Overbooked" on the Schedule page', () => {
  it('comes after "Day" and "Week", and lists only the blocks with too much work, under their day', async () => {
    const user = userEvent.setup();
    await openSchedule({
      daysAhead: 14,
      blocks: [toBlock('Focus', { entries }), toBlock('Evening')],
      taskViews,
      tasks: [toTask('write', 'Write', [45])],
      events: [
        timed('Evening', '2026-12-28T19:00', '2026-12-28T20:00'),
        timed('Focus', '2026-12-29T09:00', '2026-12-29T09:30'),
        timed('Evening', '2026-12-29T19:00', '2026-12-29T20:00'),
      ],
    });
    const choices = await screen.findAllByRole('radio');
    expect(choices.map(choice => choice.props.accessibilityLabel)).toEqual([
      'Day',
      'Week',
      'Overbooked',
    ]);

    await user.press(screen.getByRole('radio', { name: 'Overbooked' }));

    expect(screen.getByRole('heading', { name: title })).toBeOnTheScreen();
    expect(screen.queryByRole('heading', { name: 'Monday, Dec 28' })).toBeNull();
    expect(screen.getByRole('heading', { name: 'Tuesday, Dec 29' })).toBeOnTheScreen();
    expect(readScheduleRows(title)).toEqual(['9:00, Focus, over by 15 min']);
    expect(screen.queryByRole('button', { name: /^(?:Previous|Next)/ })).toBeNull();
  });

  it('is still chosen when you come back from a block', async () => {
    const user = userEvent.setup();
    const focus = toBlock('Focus', { entries });
    await openSchedule({
      blocks: [focus],
      taskViews,
      tasks: [toTask('write', 'Write', [45])],
      events: [timed('Focus', '2026-12-29T09:00', '2026-12-29T09:30')],
    });
    await user.press(await screen.findByRole('radio', { name: 'Overbooked' }));

    await user.press(screen.getByRole('link', { name: /Focus/ }));
    expect(screen).toHavePathname(`/blocks/${focus.id}`);
    await user.press(await screen.findByRole('button', { name: 'Back to the schedule' }));

    expect(screen.getByRole('radio', { name: 'Overbooked' })).toBeChecked();
    expect(screen.getByRole('link', { name: /Focus/ })).toBeOnTheScreen();
  });

  it('goes to today when you choose "Day"', async () => {
    const user = userEvent.setup();
    await openSchedule({});
    await user.press(await screen.findByRole('radio', { name: 'Overbooked' }));

    await user.press(screen.getByRole('radio', { name: 'Day' }));

    expect(screen.getByRole('heading', { name: 'Monday, Dec 28' })).toBeOnTheScreen();
  });

  it('says that no block has too much work in the next 7 days', async () => {
    const user = userEvent.setup();
    await openSchedule({ daysAhead: 14 });

    await user.press(await screen.findByRole('radio', { name: 'Overbooked' }));

    expect(screen.getByText('No block has too much work in the next 7 days.')).toBeOnTheScreen();
    expect(screen.queryByText(/^Your calendar has been read until/)).toBeNull();
  });

  it('says until when the calendar has been read when that is fewer than 7 days', async () => {
    const user = userEvent.setup();
    await openSchedule({ daysAhead: 2 });

    await user.press(await screen.findByRole('radio', { name: 'Overbooked' }));

    expect(screen.getByText('No block has too much work.')).toBeOnTheScreen();
    expect(
      screen.getByText('Your calendar has been read until Wednesday, Dec 30 at 6:00.')
    ).toBeOnTheScreen();
  });

  it('no longer lists a block after its event gets long enough, and lists it again after a task is added', async () => {
    const user = userEvent.setup();
    const { calendarApi, clients, deviceData } = await openSchedule({
      daysAhead: 14,
      blocks: [toBlock('Focus', { entries })],
      taskViews,
      tasks: [toTask('write', 'Write', [45])],
      events: [timed('Focus', '2026-12-29T09:00', '2026-12-29T09:30')],
    });
    await user.press(await screen.findByRole('radio', { name: 'Overbooked' }));
    expect(screen.getByRole('link', { name: '9:00, Focus, over by 15 min' })).toBeOnTheScreen();

    calendarApi.events = [timed('Focus', '2026-12-29T09:00', '2026-12-29T09:45')];
    await act(async () => deviceData.notify('calendarRead'));
    expect(
      await screen.findByText('No block has too much work in the next 7 days.')
    ).toBeOnTheScreen();

    await clients.taskApi.createTask(
      { title: 'Pay rent', status: 'ready' },
      new AbortController().signal
    );
    await act(async () => deviceData.notify('copyReplaced'));

    expect(await screen.findByRole('link', { name: /^9:00, Focus, over by/ })).toBeOnTheScreen();
  });
});

import { act, screen, userEvent } from '@testing-library/react-native';

import { SessionFake } from '../../_fakes/authentication/session.fake';
import { toBlock } from '../../_fixtures/block/block-pages';
import { timed } from '../../_fixtures/day-timeline/day-pages';
import { openSchedule, readScheduleRows } from '../../_fixtures/plan-view/schedule-page';
import { toTask } from '../../_fixtures/routine/routine-editor';
import { toTaskView } from '../../_fixtures/task-view/task-view';

describe('the blocks and tasks on the Schedule page', () => {
  it('are not shown to someone who is not signed in', async () => {
    const session = new SessionFake('signed-out');

    await openSchedule({ session, blocks: [toBlock('Morning')] });

    expect(screen).toHavePathname('/sign-in');
  });

  it('no longer shows a block that you delete on another device', async () => {
    const { blockApi, deviceData } = await openSchedule({
      blocks: [toBlock('Morning')],
      events: [timed('Morning', '2026-12-28T07:00', '2026-12-28T08:00')],
    });
    await screen.findByRole('link', { name: /Morning/ });

    jest.spyOn(blockApi, 'listBlocks').mockResolvedValue([]);
    await act(async () => deviceData.notify('copyReplaced'));

    expect(await screen.findByText('No blocks on this day.')).toBeOnTheScreen();
    expect(screen.queryByRole('link', { name: /Morning/ })).not.toBeOnTheScreen();
  });

  it('shows two tasks with the same name on their own rows', async () => {
    await openSchedule({
      blocks: [toBlock('Focus', { entries: [{ id: 'every-task', taskViewId: 'everything' }] })],
      taskViews: [toTaskView('everything', 'Everything')],
      tasks: [toTask('first', 'Write', [10]), toTask('second', 'Write', [15])],
      events: [timed('Focus', '2026-12-28T09:00', '2026-12-28T10:00')],
    });

    await screen.findByRole('link', { name: /Focus/ });

    expect(readScheduleRows('Monday, Dec 28')).toEqual([
      '9:00, Focus, 25 min of 1 h',
      'Write, 10 min',
      'Write, 15 min',
    ]);
  });

  it('still shows the week when you come back from a block', async () => {
    const user = userEvent.setup();
    await openSchedule({
      blocks: [toBlock('Morning')],
      events: [timed('Morning', '2026-12-29T07:00', '2026-12-29T08:00')],
    });
    await user.press(await screen.findByRole('radio', { name: 'Week' }));

    await user.press(screen.getByRole('link', { name: /Morning/ }));
    await user.press(await screen.findByRole('button', { name: 'Back to the schedule' }));

    expect(screen.getByRole('radio', { name: 'Week' })).toBeChecked();
    expect(screen.getByRole('link', { name: /Morning/ })).toBeOnTheScreen();
  });
});

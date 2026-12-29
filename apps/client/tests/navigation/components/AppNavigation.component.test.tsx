import { screen, userEvent, within } from '@testing-library/react-native';

import { TaskApiFake } from '../../_fakes/task/task-api.fake';
import { createAppClientsFake } from '../../_fixtures/app-clients.fake';
import { withPhoneScreen } from '../../_fixtures/phone-screen';
import { openTasks } from '../../_fixtures/task/task-routes';

describe('app navigation', () => {
  it('reaches Plan from the sidebar, next to the app name, on a wide screen', async () => {
    await openTasks(createAppClientsFake(), '/settings');

    expect(await screen.findByText('Run My Day')).toBeOnTheScreen();
    const areas = screen.getByLabelText('Areas');
    expect(within(areas).getByRole('tab', { name: 'Plan' })).not.toBeSelected();

    await userEvent.setup().press(within(areas).getByRole('tab', { name: 'Plan' }));

    expect(await screen.findByRole('tab', { name: 'Tasks' })).toBeSelected();
    expect(within(areas).getByRole('tab', { name: 'Plan' })).toBeSelected();
  });

  it('shows Plan in a bottom bar, without the app name, on a narrow screen', async () => {
    await withPhoneScreen(async () => {
      await openTasks(createAppClientsFake());

      const areas = await screen.findByLabelText('Areas');

      expect(within(areas).getByRole('tab', { name: 'Plan' })).toBeSelected();
      expect(screen.queryByText('Run My Day')).toBeNull();
    });
  });

  it('shows the bottom bar on the Tasks page, in the task editor, and in Settings on a narrow screen', async () => {
    const taskApi = new TaskApiFake([
      {
        id: 'a',
        createdAt: '2026-12-10T10:00:00.000Z',
        lastCompletedAt: null,
        completionCount: 0,
        status: 'ready' as const,
        priority: 'none' as const,
        notes: '',
        due: null,
        repeat: null,
        title: 'Pay rent',
        groups: [],
        steps: [
          {
            id: 's1',
            title: 'Pay rent',
            estimateSeconds: 300,
            loopCount: 1,
            waitForDone: false,
            groupId: null,
            status: 'ready' as const,
            timeSpentSeconds: null,
            finishedRounds: 0,
            finishedLoops: 0,
          },
        ],
      },
    ]);
    await withPhoneScreen(async () => {
      await openTasks(createAppClientsFake({ taskApi }), '/tasks/a');
      const user = userEvent.setup();

      await user.press(await screen.findByRole('button', { name: 'Back to tasks' }));

      expect(await screen.findByLabelText('Areas')).toBeOnTheScreen();

      await user.press(screen.getByRole('link', { name: 'Pay rent' }));

      expect(await screen.findByRole('button', { name: 'Back to tasks' })).toBeOnTheScreen();
      expect(screen.getByLabelText('Areas')).toBeOnTheScreen();

      await user.press(screen.getByRole('button', { name: 'Back to tasks' }));
      await user.press(await screen.findByRole('button', { name: 'Account' }));
      await user.press(screen.getByRole('menuitem', { name: 'Settings' }));

      expect(await screen.findByRole('heading', { name: 'Settings' })).toBeOnTheScreen();
      expect(screen.getByLabelText('Areas')).toBeOnTheScreen();
    });
  });

  it('shows the pages of the area, with the current page selected', async () => {
    const taskApi = new TaskApiFake([
      {
        id: 'a',
        createdAt: '2026-12-10T10:00:00.000Z',
        lastCompletedAt: null,
        completionCount: 0,
        status: 'ready' as const,
        priority: 'none' as const,
        notes: '',
        due: null,
        repeat: null,
        title: 'Pay rent',
        groups: [],
        steps: [
          {
            id: 's1',
            title: 'Pay rent',
            estimateSeconds: 300,
            loopCount: 1,
            waitForDone: false,
            groupId: null,
            status: 'ready' as const,
            timeSpentSeconds: null,
            finishedRounds: 0,
            finishedLoops: 0,
          },
        ],
      },
      {
        id: 'b',
        createdAt: '2026-12-10T11:00:00.000Z',
        lastCompletedAt: null,
        completionCount: 0,
        status: 'ready' as const,
        priority: 'none' as const,
        notes: '',
        due: null,
        repeat: null,
        title: 'Call the dentist',
        groups: [],
        steps: [
          {
            id: 's2',
            title: 'Call the dentist',
            estimateSeconds: 300,
            loopCount: 1,
            waitForDone: false,
            groupId: null,
            status: 'ready' as const,
            timeSpentSeconds: null,
            finishedRounds: 0,
            finishedLoops: 0,
          },
        ],
      },
    ]);
    await openTasks(createAppClientsFake({ taskApi }));

    const tabs = await screen.findByLabelText('Plan pages');

    expect(await within(tabs).findByRole('tab', { name: 'Tasks' })).toBeSelected();
  });

  it('keeps the task list without loading it again when the user presses the current tab or area', async () => {
    const taskApi = new TaskApiFake([
      {
        id: 'a',
        createdAt: '2026-12-10T10:00:00.000Z',
        lastCompletedAt: null,
        completionCount: 0,
        status: 'ready' as const,
        priority: 'none' as const,
        notes: '',
        due: null,
        repeat: null,
        title: 'Pay rent',
        groups: [],
        steps: [
          {
            id: 's1',
            title: 'Pay rent',
            estimateSeconds: 300,
            loopCount: 1,
            waitForDone: false,
            groupId: null,
            status: 'ready' as const,
            timeSpentSeconds: null,
            finishedRounds: 0,
            finishedLoops: 0,
          },
        ],
      },
    ]);
    await openTasks(createAppClientsFake({ taskApi }));
    const user = userEvent.setup();

    await screen.findByRole('link', { name: 'Pay rent' });
    const listReadsBefore = taskApi.listSignals.length;
    await user.press(screen.getByRole('tab', { name: 'Tasks' }));
    await user.press(screen.getByRole('tab', { name: 'Plan' }));

    expect(screen.getByRole('link', { name: 'Pay rent' })).toBeOnTheScreen();
    expect(taskApi.listSignals).toHaveLength(listReadsBefore);
  });
});

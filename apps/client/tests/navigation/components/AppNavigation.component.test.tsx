import { screen, userEvent, within } from '@testing-library/react-native';

import { SessionFake } from '../../_fakes/authentication/session.fake';
import { TaskApiFake } from '../../_fakes/task/task-api.fake';
import { createAppClientsFake } from '../../_fixtures/app-clients.fake';
import { getOnlyHostElement } from '../../_fixtures/host-element';
import { withPhoneScreen } from '../../_fixtures/phone-screen';
import { openTasks } from '../../_fixtures/task/task-routes';

describe('app navigation', () => {
  it('reaches Plan from the sidebar, next to the app name, on a wide screen', async () => {
    await openTasks(createAppClientsFake(), '/settings');

    expect(await screen.findByText('Run My Day')).toBeOnTheScreen();
    const areas = screen.getByLabelText('Areas');
    expect(within(areas).getByRole('tab', { name: 'Plan' })).not.toBeSelected();

    await userEvent.setup().press(within(areas).getByRole('tab', { name: 'Plan' }));

    expect(await screen.findByRole('tab', { name: 'Tasks 0' })).toBeSelected();
    expect(within(areas).getByRole('tab', { name: 'Plan' })).toBeSelected();
  });

  it('shows Plan in a bottom bar, without the app name, on a narrow screen', async () => {
    await withPhoneScreen(async () => {
      await openTasks(createAppClientsFake());

      const areas = await screen.findByLabelText('Areas');

      expect(within(areas).getByRole('tab', { name: 'Plan' })).toBeSelected();
      expect(screen.queryByText('Run My Day')).toBeNull();
      expect(screen.getByRole('heading', { name: 'Plan' })).toBeOnTheScreen();
    });
  });

  it('hides the bottom bar in the task editor and Settings on a narrow screen', async () => {
    const taskApi = new TaskApiFake([
      {
        id: 'a',
        createdAt: '2026-12-10T10:00:00.000Z',
        status: 'ready' as const,
        due: null,
        repeat: null,
        title: 'Pay rent',
        steps: [
          {
            id: 's1',
            title: 'Pay rent',
            estimateSeconds: 300,
            status: 'ready' as const,
            timeSpentSeconds: null,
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
      expect(screen.queryByLabelText('Areas')).toBeNull();

      await user.press(screen.getByRole('button', { name: 'Account' }));
      await user.press(screen.getByRole('menuitem', { name: 'Settings' }));

      expect(await screen.findByRole('heading', { name: 'Settings' })).toBeOnTheScreen();
      expect(screen.queryByLabelText('Areas')).toBeNull();
    });
  });

  it('hides the bottom bar while the page scrolls down and shows it on a scroll up', async () => {
    await withPhoneScreen(async () => {
      await openTasks(createAppClientsFake());
      await screen.findByText('No tasks yet.');
      const page = getOnlyHostElement(node => node.type === 'RCTScrollView');

      await userEvent.scrollTo(page, { y: 120 });

      expect(screen.queryByLabelText('Areas')).toBeNull();

      await userEvent.scrollTo(page, { y: 116 });

      expect(screen.queryByLabelText('Areas')).toBeNull();

      await userEvent.scrollTo(page, { y: 60 });

      expect(screen.getByLabelText('Areas')).toBeOnTheScreen();
    });
  });

  it('shows the bottom bar again at the top of the page', async () => {
    await withPhoneScreen(async () => {
      await openTasks(createAppClientsFake());
      await screen.findByText('No tasks yet.');
      const page = getOnlyHostElement(node => node.type === 'RCTScrollView');

      await userEvent.scrollTo(page, { y: 120 });
      await userEvent.scrollTo(page, { y: 0 });

      expect(screen.getByLabelText('Areas')).toBeOnTheScreen();
    });
  });

  it("shows the area's tabs with the number of tasks on the current tab", async () => {
    const taskApi = new TaskApiFake([
      {
        id: 'a',
        createdAt: '2026-12-10T10:00:00.000Z',
        status: 'ready' as const,
        due: null,
        repeat: null,
        title: 'Pay rent',
        steps: [
          {
            id: 's1',
            title: 'Pay rent',
            estimateSeconds: 300,
            status: 'ready' as const,
            timeSpentSeconds: null,
          },
        ],
      },
      {
        id: 'b',
        createdAt: '2026-12-10T11:00:00.000Z',
        status: 'ready' as const,
        due: null,
        repeat: null,
        title: 'Call the dentist',
        steps: [
          {
            id: 's2',
            title: 'Call the dentist',
            estimateSeconds: 300,
            status: 'ready' as const,
            timeSpentSeconds: null,
          },
        ],
      },
    ]);
    await openTasks(createAppClientsFake({ taskApi }));

    const tabs = await screen.findByLabelText('Plan pages');

    expect(await within(tabs).findByRole('tab', { name: 'Tasks 2' })).toBeSelected();
  });

  it('keeps the task list without loading it again when the user presses the current tab or area', async () => {
    const taskApi = new TaskApiFake([
      {
        id: 'a',
        createdAt: '2026-12-10T10:00:00.000Z',
        status: 'ready' as const,
        due: null,
        repeat: null,
        title: 'Pay rent',
        steps: [
          {
            id: 's1',
            title: 'Pay rent',
            estimateSeconds: 300,
            status: 'ready' as const,
            timeSpentSeconds: null,
          },
        ],
      },
    ]);
    await openTasks(createAppClientsFake({ taskApi }));
    const user = userEvent.setup();

    await user.press(await screen.findByRole('tab', { name: 'Tasks 1' }));
    await user.press(screen.getByRole('tab', { name: 'Plan' }));

    expect(screen.getByRole('link', { name: 'Pay rent' })).toBeOnTheScreen();
    expect(taskApi.listSignals).toHaveLength(1);
  });

  it('shows a back button in place of the tabs in the task editor and returns with it', async () => {
    const taskApi = new TaskApiFake([
      {
        id: 'a',
        createdAt: '2026-12-10T10:00:00.000Z',
        status: 'ready' as const,
        due: null,
        repeat: null,
        title: 'Pay rent',
        steps: [
          {
            id: 's1',
            title: 'Pay rent',
            estimateSeconds: 300,
            status: 'ready' as const,
            timeSpentSeconds: null,
          },
        ],
      },
    ]);
    await openTasks(createAppClientsFake({ taskApi }), '/tasks/a');
    const back = await screen.findByRole('button', { name: 'Back to tasks' });

    expect(screen.queryByLabelText('Plan pages')).toBeNull();

    await userEvent.setup().press(back);

    expect(await screen.findByRole('tab', { name: 'Tasks 1' })).toBeSelected();
  });

  it('opens Settings from the account menu as a page with a back button', async () => {
    await openTasks(createAppClientsFake());
    const user = userEvent.setup();

    await user.press(await screen.findByRole('button', { name: 'Account' }));
    await user.press(screen.getByRole('menuitem', { name: 'Settings' }));

    expect(await screen.findByRole('heading', { name: 'Settings' })).toBeOnTheScreen();
    expect(screen.queryByLabelText('Plan pages')).toBeNull();

    await user.press(screen.getByRole('button', { name: 'Back' }));

    expect(await screen.findByLabelText('Plan pages')).toBeOnTheScreen();
  });

  it("shows the first letter of the user's name on the account button", async () => {
    const session = new SessionFake('signed-in', 'ada');
    await openTasks(createAppClientsFake({ session }));

    const account = await screen.findByRole('button', { name: 'Account' });

    expect(account).toHaveTextContent('A');
  });

  it('shows no letter on the account button when the name is unknown', async () => {
    const session = new SessionFake('signed-in', '');
    await openTasks(createAppClientsFake({ session }));

    const account = await screen.findByRole('button', { name: 'Account' });

    expect(account).toHaveTextContent('');
  });
});

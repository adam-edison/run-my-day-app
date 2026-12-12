import { screen, userEvent, within } from '@testing-library/react-native';

import { TaskApiFake } from '../../_fakes/task/task-api.fake';
import { createAppClientsFake } from '../../_fixtures/app-clients.fake';
import { withPhoneScreen } from '../../_fixtures/phone-screen';
import { openTasks } from '../../_fixtures/task/task-routes';

describe('app navigation', () => {
  it('shows the areas in a sidebar with the app name on a wide screen', async () => {
    await openTasks(createAppClientsFake());

    const areas = await screen.findByLabelText('Areas');

    expect(within(areas).getByText('Run My Day')).toBeOnTheScreen();
    expect(within(areas).getByLabelText('Plan')).toBeSelected();
  });

  it('shows the areas in a bottom bar without the app name on a narrow screen', async () => {
    await withPhoneScreen(async () => {
      await openTasks(createAppClientsFake());

      const areas = await screen.findByLabelText('Areas');

      expect(within(areas).queryByText('Run My Day')).toBeNull();
      expect(within(areas).getByLabelText('Plan')).toBeSelected();
      expect(screen.getByRole('heading', { name: 'Plan' })).toBeOnTheScreen();
    });
  });

  it('opens the first page of an area from the bottom bar', async () => {
    await withPhoneScreen(async () => {
      await openTasks(createAppClientsFake(), '/settings');

      const areas = await screen.findByLabelText('Areas');
      await userEvent.setup().press(within(areas).getByLabelText('Plan'));

      expect(await screen.findByRole('tab', { name: 'Tasks 0' })).toBeSelected();
    });
  });

  it("shows the area's tabs with the number of tasks on the current tab", async () => {
    const taskApi = new TaskApiFake([
      {
        id: 'a',
        createdAt: '2026-12-10T10:00:00.000Z',
        due: null,
        title: 'Pay rent',
        steps: [{ id: 's1', title: 'Pay rent', estimateSeconds: 300 }],
      },
      {
        id: 'b',
        createdAt: '2026-12-10T11:00:00.000Z',
        due: null,
        title: 'Call the dentist',
        steps: [{ id: 's2', title: 'Call the dentist', estimateSeconds: 300 }],
      },
    ]);
    await openTasks(createAppClientsFake({ taskApi }));

    const tabs = await screen.findByLabelText('Plan pages');

    expect(await within(tabs).findByRole('tab', { name: 'Tasks 2' })).toBeSelected();
  });

  it('shows a back button in place of the tabs on a sub-page and returns with it', async () => {
    await openTasks(createAppClientsFake());
    const user = userEvent.setup();

    await user.press(await screen.findByRole('button', { name: 'Account' }));
    await user.press(screen.getByRole('button', { name: 'Settings' }));

    expect(await screen.findByRole('heading', { name: 'Settings' })).toBeOnTheScreen();
    expect(screen.queryByLabelText('Plan pages')).toBeNull();

    await user.press(screen.getByRole('button', { name: 'Back' }));

    expect(await screen.findByLabelText('Plan pages')).toBeOnTheScreen();
  });

  it("shows the user's initial on the account button", async () => {
    await openTasks(createAppClientsFake());

    const account = await screen.findByRole('button', { name: 'Account' });

    expect(account).toHaveTextContent('A');
  });
});

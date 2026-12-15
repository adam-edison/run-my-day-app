import { screen, userEvent } from '@testing-library/react-native';

import { SessionFake } from '../../_fakes/authentication/session.fake';
import { createAppClientsFake } from '../../_fixtures/app-clients.fake';
import { openTasks } from '../../_fixtures/task/task-routes';

describe('account button', () => {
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

import { screen, userEvent } from '@testing-library/react-native';

import { openRefusedRun } from '../../_fixtures/routine-run/run-screen';
import { toTask } from '../../_fixtures/routine/routine-editor';

const firstNotice = '“Step 1” was not saved, because it or its task was deleted.';
const secondNotice = '“Step 2” was not saved, because it or its task was deleted.';

describe('the notice about steps that were not saved', () => {
  it('shows one notice at a time, shows the next one after OK, and closes the last one', async () => {
    const user = userEvent.setup();
    await openRefusedRun(toTask('shower', 'Shower', [5, 5, 5]));
    await user.press(screen.getByRole('button', { name: 'Done' }));
    await user.press(screen.getByRole('button', { name: 'Done' }));

    expect(await screen.findByText(firstNotice)).toBeOnTheScreen();
    expect(screen.queryByText(secondNotice)).not.toBeOnTheScreen();

    await user.press(screen.getByRole('button', { name: 'OK' }));

    expect(await screen.findByText(secondNotice)).toBeOnTheScreen();
    expect(screen.queryByText(firstNotice)).not.toBeOnTheScreen();

    await user.press(screen.getByRole('button', { name: 'OK' }));

    expect(screen.queryByRole('alert')).not.toBeOnTheScreen();
    expect(screen.getByRole('button', { name: 'Done' })).toBeOnTheScreen();
  });

  it('shows the notice of the last step with the end of the run', async () => {
    const user = userEvent.setup();
    await openRefusedRun(toTask('shower', 'Shower', [5]));

    await user.press(screen.getByRole('button', { name: 'Done' }));

    expect(await screen.findByText('Morning routine complete')).toBeOnTheScreen();
    expect(await screen.findByText(firstNotice)).toBeOnTheScreen();
  });
});

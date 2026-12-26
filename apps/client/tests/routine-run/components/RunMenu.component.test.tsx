import { screen, userEvent, within } from '@testing-library/react-native';

import { openMorningRun } from '../../_fixtures/routine-run/run-screen';
import { toTask } from '../../_fixtures/routine/routine-editor';

describe('the menu of a run', () => {
  it('pauses for the suggested 5 minutes', async () => {
    const user = userEvent.setup();
    await openMorningRun(toTask('shower', 'Shower', [5]));
    await user.press(screen.getByRole('button', { name: 'More' }));
    await user.press(await screen.findByRole('menuitem', { name: 'Pause for a set time' }));
    const dialog = await screen.findByLabelText('Pause for');
    const suggested = within(dialog).getByLabelText('Length').props.value;

    await user.press(within(dialog).getByRole('button', { name: 'Pause' }));

    expect(suggested).toBe('00h 05m 00s');
    expect(screen.queryByLabelText('Pause for')).not.toBeOnTheScreen();
    expect(screen.getByText('Paused for 5 min')).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: 'Resume' })).toBeOnTheScreen();
  });

  it('pauses for 1 h 30 min when the typed digits replace the suggested length', async () => {
    const user = userEvent.setup();
    await openMorningRun(toTask('shower', 'Shower', [5]));
    await user.press(screen.getByRole('button', { name: 'More' }));
    await user.press(await screen.findByRole('menuitem', { name: 'Pause for a set time' }));
    const dialog = await screen.findByLabelText('Pause for');

    for (const digit of ['1', '3', '0', '0', '0']) {
      await user.press(within(dialog).getByRole('button', { name: digit }));
    }
    await user.press(within(dialog).getByRole('button', { name: 'Pause' }));

    expect(screen.getByText('Paused for 1 h 30 min')).toBeOnTheScreen();
  });

  it('asks for at least 1 second, and stays open, when the length is 0', async () => {
    const user = userEvent.setup();
    await openMorningRun(toTask('shower', 'Shower', [5]));
    await user.press(screen.getByRole('button', { name: 'More' }));
    await user.press(await screen.findByRole('menuitem', { name: 'Pause for a set time' }));
    const dialog = await screen.findByLabelText('Pause for');

    await user.press(within(dialog).getByRole('button', { name: '0' }));
    await user.press(within(dialog).getByRole('button', { name: 'Pause' }));
    const error = within(dialog).queryByText('Enter at least 1 second.');
    await user.press(within(dialog).getByRole('button', { name: '7' }));

    expect(error).not.toBeNull();
    expect(within(dialog).queryByText('Enter at least 1 second.')).not.toBeOnTheScreen();
    expect(screen.queryByText(/^Paused/)).not.toBeOnTheScreen();
  });
});

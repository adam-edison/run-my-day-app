import { screen, userEvent, within } from '@testing-library/react-native';

import { openMorningRun } from '../../_fixtures/routine-run/run-screen';
import { toTask } from '../../_fixtures/routine/routine-editor';

describe('the menu of a run', () => {
  it('opens with an empty length, and asks for at least 1 second when nothing is entered', async () => {
    const user = userEvent.setup();
    await openMorningRun(toTask('shower', 'Shower', [5]));
    await user.press(screen.getByRole('button', { name: 'More' }));
    await user.press(await screen.findByRole('menuitem', { name: 'Pause for a set time' }));
    const dialog = await screen.findByLabelText('Pause for');
    const length = within(dialog).getByLabelText('Length');
    const { value, placeholder } = length.props;

    await user.press(within(dialog).getByRole('button', { name: 'Pause' }));

    expect({ value, placeholder }).toEqual({ value: '', placeholder: '00h 00m 00s' });
    expect(within(dialog).getByText('Enter at least 1 second.')).toBeOnTheScreen();
    expect(screen.queryByText(/^Paused/)).not.toBeOnTheScreen();
  });

  it('pauses for the typed 1 h 30 min, and shows the time until the run resumes', async () => {
    const user = userEvent.setup();
    await openMorningRun(toTask('shower', 'Shower', [5]));
    await user.press(screen.getByRole('button', { name: 'More' }));
    await user.press(await screen.findByRole('menuitem', { name: 'Pause for a set time' }));
    const dialog = await screen.findByLabelText('Pause for');

    for (const digit of ['1', '3', '0', '0', '0']) {
      await user.press(within(dialog).getByRole('button', { name: digit }));
    }
    await user.press(within(dialog).getByRole('button', { name: 'Pause' }));

    expect(screen.getByText(/^Paused, resumes in 1:(30:00|29:5\d)$/)).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: 'Resume' })).toBeOnTheScreen();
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

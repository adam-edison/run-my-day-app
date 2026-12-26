import { screen, userEvent, within } from '@testing-library/react-native';

import { openMorningRun } from '../../_fixtures/routine-run/run-screen';
import { toTask } from '../../_fixtures/routine/routine-editor';

describe('adding time to the current step', () => {
  it('adds 1 minute to the time left', async () => {
    const user = userEvent.setup();
    await openMorningRun(toTask('shower', 'Shower', [5]));

    await user.press(screen.getByRole('button', { name: 'Add 1 min' }));

    expect(screen.getByRole('timer', { name: 'Time left' })).toHaveTextContent(/^6:00$|^5:5\d$/);
    expect(screen.getByRole('button', { name: 'Pause' })).toBeOnTheScreen();
  });

  it('offers 2, 5, 10, and 15 min and another time, and adds the chosen 15 min', async () => {
    const user = userEvent.setup();
    await openMorningRun(toTask('shower', 'Shower', [5]));

    await user.press(screen.getByRole('button', { name: 'Add more time' }));
    const items = await screen.findAllByRole('menuitem');
    const labels = items.map(item => item.props['aria-label'] ?? item.props.accessibilityLabel);
    await user.press(screen.getByRole('menuitem', { name: '15 min' }));

    expect(labels).toEqual(['2 min', '5 min', '10 min', '15 min', 'Another time']);
    expect(screen.queryByRole('menuitem')).not.toBeOnTheScreen();
    expect(screen.getByRole('timer', { name: 'Time left' })).toHaveTextContent(/^20:00$|^19:5\d$/);
  });

  it('starts another time empty, asks for at least 1 second, and adds the typed 1 h 30 min', async () => {
    const user = userEvent.setup();
    await openMorningRun(toTask('shower', 'Shower', [5]));
    await user.press(screen.getByRole('button', { name: 'Add more time' }));
    await user.press(await screen.findByRole('menuitem', { name: 'Another time' }));
    const length = await screen.findByLabelText('Length');
    const { value, placeholder } = length.props;

    await user.press(screen.getByRole('button', { name: 'Add' }));
    const error = screen.queryByText('Enter at least 1 second.');
    for (const digit of ['1', '3', '0', '0', '0']) {
      await user.press(screen.getByRole('button', { name: digit }));
    }
    await user.press(screen.getByRole('button', { name: 'Add' }));

    expect({ value, placeholder }).toEqual({ value: '', placeholder: '00h 00m 00s' });
    expect(error).not.toBeNull();
    expect(screen.queryByText('Enter at least 1 second.')).not.toBeOnTheScreen();
    expect(screen.getByRole('timer', { name: 'Time left' })).toHaveTextContent(
      /^1:35:00$|^1:34:5\d$/
    );
  });

  it('adds 1 minute during a pause and leaves the run paused', async () => {
    const user = userEvent.setup();
    await openMorningRun(toTask('shower', 'Shower', [5]));
    await user.press(screen.getByRole('button', { name: 'Pause' }));

    await user.press(screen.getByRole('button', { name: 'Add 1 min' }));

    expect(screen.getByRole('timer', { name: 'Time left' })).toHaveTextContent(/^6:00$|^5:5\d$/);
    expect(screen.getByText('Paused')).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: 'Resume' })).toBeOnTheScreen();
  });

  it('shows the longer time on the page of steps and leaves the length of the next step', async () => {
    const user = userEvent.setup();
    await openMorningRun(toTask('breakfast', 'Breakfast', [5, 20]));

    await user.press(screen.getByRole('button', { name: 'Add 1 min' }));
    await user.press(screen.getByRole('button', { name: /^Next/ }));

    const steps = within(await screen.findByLabelText('Steps in this run'));
    expect(steps.getByText(/^(6:00|5:5\d) left$/)).toBeOnTheScreen();
    expect(steps.getByText('20 min')).toBeOnTheScreen();
  });

  it('closes another time without adding any when you press Close', async () => {
    const user = userEvent.setup();
    await openMorningRun(toTask('shower', 'Shower', [5]));
    await user.press(screen.getByRole('button', { name: 'Add more time' }));
    await user.press(await screen.findByRole('menuitem', { name: 'Another time' }));
    await user.press(await screen.findByRole('button', { name: '7' }));

    await user.press(screen.getByRole('button', { name: 'Close' }));

    expect(screen.queryByLabelText('Length')).not.toBeOnTheScreen();
    expect(screen.getByRole('timer', { name: 'Time left' })).toHaveTextContent(/^5:00$|^4:5\d$/);
  });

  it('closes the menu when the next step starts, and opens it again for that step', async () => {
    const user = userEvent.setup();
    await openMorningRun(toTask('breakfast', 'Breakfast', [5, 20]));
    await user.press(screen.getByRole('button', { name: 'Add more time' }));
    await screen.findByRole('menuitem', { name: '15 min' });

    await user.press(screen.getByRole('button', { name: 'Done' }));
    const itemAfterDone = screen.queryByRole('menuitem', { name: '15 min' });
    await user.press(screen.getByRole('button', { name: 'Add more time' }));
    await user.press(await screen.findByRole('menuitem', { name: '15 min' }));

    expect(itemAfterDone).toBeNull();
    expect(screen.getByRole('timer', { name: 'Time left' })).toHaveTextContent(/^35:00$|^34:5\d$/);
  });

  it('closes another time when the next step starts, so that step keeps its 20 min', async () => {
    const user = userEvent.setup();
    await openMorningRun(toTask('breakfast', 'Breakfast', [5, 20]));
    await user.press(screen.getByRole('button', { name: 'Add more time' }));
    await user.press(await screen.findByRole('menuitem', { name: 'Another time' }));
    await user.press(await screen.findByRole('button', { name: '7' }));

    await user.press(screen.getByRole('button', { name: 'Done' }));

    expect(screen.queryByLabelText('Length')).not.toBeOnTheScreen();
    expect(screen.getByRole('timer', { name: 'Time left' })).toHaveTextContent(/^20:00$|^19:5\d$/);
  });
});

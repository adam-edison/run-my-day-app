import { screen, userEvent, within } from '@testing-library/react-native';

import { openMorningRun } from '../../_fixtures/routine-run/run-screen';
import { toTabataTask } from '../../_fixtures/task/tabata-task';

describe('a run with loops', () => {
  it('shows the step with its round under its name, and round 2 after both steps of round 1', async () => {
    const user = userEvent.setup();
    await openMorningRun(toTabataTask(true));
    const panel = within(screen.getByLabelText('Current step'));

    expect(panel.getByRole('heading', { name: 'Work' })).toBeOnTheScreen();
    expect(panel.getByLabelText('Round 1 of 8')).toBeOnTheScreen();

    await user.press(screen.getByRole('button', { name: 'Done' }));
    await user.press(screen.getByRole('button', { name: 'Done' }));

    expect(panel.getByRole('heading', { name: 'Work' })).toBeOnTheScreen();
    expect(panel.getByLabelText('Round 2 of 8')).toBeOnTheScreen();
  });

  it('shows the round before the loop of a looped step in a looped group', async () => {
    const task = toTabataTask(true);
    const steps = task.steps.map(step => ({ ...step, loopCount: 3 }));
    await openMorningRun({ ...task, steps });

    const panel = within(screen.getByLabelText('Current step'));
    expect(panel.getByLabelText('Round 1 of 8, Loop 1 of 3')).toBeOnTheScreen();
  });

  it('shows no round and no loop for a step that plays once', async () => {
    await openMorningRun(toTabataTask(false));

    const panel = within(screen.getByLabelText('Current step'));
    expect(panel.getByRole('heading', { name: 'Work' })).toBeOnTheScreen();
    expect(panel.queryByText(/\d of \d/)).not.toBeOnTheScreen();
  });
});

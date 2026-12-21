import { screen, userEvent, within } from '@testing-library/react-native';

import { openMorningRun } from '../../_fixtures/routine-run/run-screen';
import { toTabataTask } from '../../_fixtures/task/tabata-task';

describe('a run with loops', () => {
  it('shows the task, the step, and the round with one bar for each of 8 rounds', async () => {
    await openMorningRun(toTabataTask(true));

    const panel = within(screen.getByLabelText('Current step'));
    expect(panel.getByText('Tabata')).toBeOnTheScreen();
    expect(panel.getByRole('heading', { name: 'Work' })).toBeOnTheScreen();
    expect(panel.getByText('Round')).toBeOnTheScreen();
    expect(panel.getByText('1 of 8')).toBeOnTheScreen();
    expect(panel.getByText('Step 1 of 17')).toBeOnTheScreen();
    expect(screen.getAllByTestId('loop-bar', { includeHiddenElements: true })).toHaveLength(8);
  });

  it('shows round 2 of 13 with one filling bar after both steps of round 1', async () => {
    const user = userEvent.setup();
    const task = toTabataTask(true);
    const groups = task.groups.map(group => ({ ...group, loopCount: 13 }));
    await openMorningRun({ ...task, groups });

    await user.press(screen.getByRole('button', { name: 'Done' }));
    await user.press(screen.getByRole('button', { name: 'Done' }));

    const panel = within(screen.getByLabelText('Current step'));
    expect(panel.getByText('2 of 13')).toBeOnTheScreen();
    expect(screen.getAllByTestId('filling-loop-bar', { includeHiddenElements: true })).toHaveLength(
      1
    );
    expect(screen.queryAllByTestId('loop-bar', { includeHiddenElements: true })).toEqual([]);
  });

  it('shows the loop of a looped step under its name and the round above it', async () => {
    const task = toTabataTask(true);
    const steps = task.steps.map(step => ({ ...step, loopCount: 3 }));
    await openMorningRun({ ...task, steps });

    const panel = within(screen.getByLabelText('Current step'));
    expect(panel.getByText('Loop 1 of 3')).toBeOnTheScreen();
    expect(panel.getByText('1 of 8')).toBeOnTheScreen();
    expect(screen.getAllByTestId('loop-bar', { includeHiddenElements: true })).toHaveLength(3);
  });
});

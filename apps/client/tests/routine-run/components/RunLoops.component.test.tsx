import { screen, userEvent, within } from '@testing-library/react-native';

import { openMorningRun } from '../../_fixtures/routine-run/run-screen';
import { toLoopedTabata } from '../../_fixtures/routine-run/tabata-run';
import {
  finishSteps,
  getCurrentStep,
  getRunRows,
  openRunRows,
} from '../../_fixtures/routine-run/timed-run';
import { toPushUpTask } from '../../_fixtures/task/push-up-task';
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

  it('shows the round of both groups of the push-up workout, with the outer one first', async () => {
    await openMorningRun(toPushUpTask(true));

    const panel = within(screen.getByLabelText('Current step'));
    expect(panel.getByRole('heading', { name: 'Down' })).toBeOnTheScreen();
    expect(panel.getByLabelText('Set 1 of 3, Rep 1 of 10')).toBeOnTheScreen();
  });

  it('shows no round and no loop for a step that plays once', async () => {
    await openMorningRun(toTabataTask(false));

    const panel = within(screen.getByLabelText('Current step'));
    expect(panel.getByRole('heading', { name: 'Work' })).toBeOnTheScreen();
    expect(panel.queryByText(/\d of \d/)).not.toBeOnTheScreen();
  });
});

describe('the rounds of a group on the page of steps', () => {
  it('shows the round of the run, and checks off only the steps that are over in each round', async () => {
    const user = userEvent.setup();
    await openMorningRun(toLoopedTabata(3));

    for (const round of [1, 2, 3]) {
      expect(getCurrentStep().getByLabelText(`Round ${round} of 3`)).toBeOnTheScreen();

      await finishSteps(user, 1);
      await openRunRows(user, round === 3 ? 'Next Set break' : 'Next Work');

      const rows = getRunRows();
      expect(rows).toHaveLength(5);
      expect(rows[1]).toHaveTextContent(new RegExp(`Round.*${round} of 3`));
      expect(within(rows[2]!).getByLabelText('Done')).toBeOnTheScreen();
      expect(rows[3]!.props['aria-current']).toBe('step');
      expect(screen.getAllByLabelText('Done')).toHaveLength(1);

      await user.press(screen.getByRole('button', { name: 'Back' }));
      await finishSteps(user, 1);
    }

    expect(getCurrentStep().getByRole('heading', { name: 'Set break' })).toBeOnTheScreen();

    await openRunRows(user, 'All steps');

    expect(within(getRunRows()[1]!).getByLabelText('Done')).toBeOnTheScreen();
  });
});

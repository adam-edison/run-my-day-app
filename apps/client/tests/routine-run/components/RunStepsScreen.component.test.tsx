import { screen, userEvent, within } from '@testing-library/react-native';

import { createRoutineClients, toRoutine, toTask } from '../../_fixtures/routine/routine-editor';
import { openMorningRun } from '../../_fixtures/routine-run/run-screen';
import { toTabataTask } from '../../_fixtures/task/tabata-task';
import { openTasks } from '../../_fixtures/task/task-routes';

describe('the page of steps of a run', () => {
  it('shows the step number and the open task and group of the current step', async () => {
    const user = userEvent.setup();
    await openMorningRun(toTabataTask(true));

    await user.press(screen.getByRole('button', { name: 'Next Rest' }));

    const steps = within(await screen.findByLabelText('Steps in this run'));
    expect(screen.getByRole('heading', { name: 'Step 1 of 17' })).toBeOnTheScreen();
    expect(steps.getByText('Tabata')).toBeOnTheScreen();
    expect(steps.getByText('3 steps')).toBeOnTheScreen();
    expect(steps.getByText('1 of 8')).toBeOnTheScreen();
    expect(steps.getByText('Work')).toBeOnTheScreen();
    expect(steps.getByText('Set break')).toBeOnTheScreen();
  });

  it('opens a closed task and closes it again', async () => {
    const user = userEvent.setup();
    const shower = toTask('shower', 'Shower', [5]);
    const breakfast = toTask('breakfast', 'Breakfast', [10, 20]);
    const routine = toRoutine('morning', 'Morning routine', [shower, breakfast]);
    const { clients } = createRoutineClients([routine], [shower, breakfast]);
    await openTasks(clients, '/routines/morning/run');
    await user.press(await screen.findByRole('button', { name: /^Next/ }));
    const steps = within(await screen.findByLabelText('Steps in this run'));
    const isStepShownAtFirst = steps.queryByText('Step 2') !== null;

    await user.press(steps.getByRole('button', { name: /Breakfast/ }));
    const isStepShownWhenOpen = steps.queryByText('Step 2') !== null;
    await user.press(steps.getByRole('button', { name: /Breakfast/ }));

    expect({ isStepShownAtFirst, isStepShownWhenOpen }).toEqual({
      isStepShownAtFirst: false,
      isStepShownWhenOpen: true,
    });
    expect(steps.queryByText('Step 2')).not.toBeOnTheScreen();
  });

  it('says that nothing is running and starts no run when its address is opened without a run', async () => {
    const shower = toTask('shower', 'Shower', [5]);
    const routine = toRoutine('morning', 'Morning routine', [shower]);
    const { clients } = createRoutineClients([routine], [shower]);

    await openTasks(clients, '/routines/morning/run/steps');

    expect(await screen.findByText('Start a routine from the Routines page.')).toBeOnTheScreen();
    expect(screen.queryByLabelText('Steps in this run')).not.toBeOnTheScreen();
  });
});

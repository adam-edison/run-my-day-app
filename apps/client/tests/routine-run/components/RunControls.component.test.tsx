import { screen, userEvent, within } from '@testing-library/react-native';

import { openMorningRun } from '../../_fixtures/routine-run/run-screen';
import { toTask } from '../../_fixtures/routine/routine-editor';

describe('run controls', () => {
  it('shows Done and Pause while running and no Stop', async () => {
    await openMorningRun(toTask('shower', 'Shower', [5]));

    expect(screen.getByRole('button', { name: 'Done' })).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: 'Pause' })).toBeOnTheScreen();
    expect(screen.queryByRole('button', { name: 'Stop' })).not.toBeOnTheScreen();
  });

  it('shows Done, Resume and Stop while paused', async () => {
    const user = userEvent.setup();
    await openMorningRun(toTask('shower', 'Shower', [5]));

    await user.press(screen.getByRole('button', { name: 'Pause' }));

    expect(screen.getByRole('button', { name: 'Done' })).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: 'Resume' })).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: 'Stop' })).toBeOnTheScreen();
    expect(screen.queryByRole('button', { name: 'Pause' })).not.toBeOnTheScreen();
  });

  it('shows Paused in place of the end time and above the countdown', async () => {
    const user = userEvent.setup();
    await openMorningRun(toTask('shower', 'Shower', [5]));

    await user.press(screen.getByRole('button', { name: 'Pause' }));

    expect(screen.getAllByText('Paused')).toHaveLength(2);
    expect(screen.queryByText(/^ends /)).not.toBeOnTheScreen();
    expect(screen.getByRole('timer', { name: 'Time left' })).toHaveTextContent('5:00');
  });

  it('resumes running', async () => {
    const user = userEvent.setup();
    await openMorningRun(toTask('shower', 'Shower', [5]));
    await user.press(screen.getByRole('button', { name: 'Pause' }));

    await user.press(screen.getByRole('button', { name: 'Resume' }));

    expect(screen.getByRole('button', { name: 'Pause' })).toBeOnTheScreen();
    expect(screen.queryByRole('button', { name: 'Resume' })).not.toBeOnTheScreen();
  });

  it('asks "Stop Morning routine?", and leaves the run paused on Keep running', async () => {
    const user = userEvent.setup();
    const { taskApi } = await openMorningRun(toTask('shower', 'Shower', [5]));
    await user.press(screen.getByRole('button', { name: 'Pause' }));

    await user.press(screen.getByRole('button', { name: 'Stop' }));
    const dialog = screen.getByLabelText('Stop Morning routine?');
    await user.press(within(dialog).getByRole('button', { name: 'Keep running' }));

    expect(screen.queryByText('Stop Morning routine?')).not.toBeOnTheScreen();
    expect(screen.getByRole('button', { name: 'Resume' })).toBeOnTheScreen();
    expect(taskApi.tasks[0]?.steps[0]?.status).toBe('ready');
  });

  it('shows "Morning routine stopped" after Stop is confirmed, and saves the step as Interrupted', async () => {
    const user = userEvent.setup();
    const { taskApi } = await openMorningRun(toTask('shower', 'Shower', [5]));
    await user.press(screen.getByRole('button', { name: 'Pause' }));
    await user.press(screen.getByRole('button', { name: 'Stop' }));

    const dialog = screen.getByLabelText('Stop Morning routine?');
    await user.press(within(dialog).getByRole('button', { name: 'Stop' }));

    expect(await screen.findByText('Morning routine stopped')).toBeOnTheScreen();
    expect(screen.queryByRole('button', { name: 'Done' })).not.toBeOnTheScreen();
    expect(taskApi.tasks[0]?.steps[0]?.status).toBe('interrupted');
  });

  it('starts an interrupted step of 5 min with 3 min elapsed at 2:00', async () => {
    const task = toTask('bag', 'Pack gym bag', [5]);
    const steps = task.steps.map(step => ({
      ...step,
      status: 'interrupted' as const,
      timeSpentSeconds: 180,
    }));

    await openMorningRun({ ...task, steps });

    expect(screen.getByRole('timer', { name: 'Time left' })).toHaveTextContent('2:00');
  });
});

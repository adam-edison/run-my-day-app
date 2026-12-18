import { screen, userEvent } from '@testing-library/react-native';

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

  it('pauses and keeps the countdown value', async () => {
    const user = userEvent.setup();
    await openMorningRun(toTask('shower', 'Shower', [5]));
    const before = screen.getByRole('timer', { name: 'Time left' }).props.children;

    await user.press(screen.getByRole('button', { name: 'Pause' }));

    expect(screen.getAllByText('Paused').length).toBeGreaterThan(0);
    expect(screen.getByRole('timer', { name: 'Time left' }).props.children).toBe(before);
  });

  it('resumes running', async () => {
    const user = userEvent.setup();
    await openMorningRun(toTask('shower', 'Shower', [5]));
    await user.press(screen.getByRole('button', { name: 'Pause' }));

    await user.press(screen.getByRole('button', { name: 'Resume' }));

    expect(screen.getByRole('button', { name: 'Pause' })).toBeOnTheScreen();
    expect(screen.queryByRole('button', { name: 'Resume' })).not.toBeOnTheScreen();
  });

  it('opens stop confirmation and keeps running on Keep running', async () => {
    const user = userEvent.setup();
    await openMorningRun(toTask('shower', 'Shower', [5]));
    await user.press(screen.getByRole('button', { name: 'Pause' }));

    await user.press(screen.getByRole('button', { name: 'Stop' }));

    expect(screen.getByText('Stop Morning routine?')).toBeOnTheScreen();
    await user.press(screen.getByRole('button', { name: 'Keep running' }));

    expect(screen.queryByText('Stop Morning routine?')).not.toBeOnTheScreen();
    expect(screen.getByRole('button', { name: 'Resume' })).toBeOnTheScreen();
  });

  it('shows the stopped screen after confirming stop', async () => {
    const user = userEvent.setup();
    await openMorningRun(toTask('shower', 'Shower', [5]));
    await user.press(screen.getByRole('button', { name: 'Pause' }));
    await user.press(screen.getByRole('button', { name: 'Stop' }));

    const stopButtons = screen.getAllByRole('button', { name: 'Stop' });
    await user.press(stopButtons[stopButtons.length - 1]!);

    expect(await screen.findByText('Morning routine stopped')).toBeOnTheScreen();
    expect(screen.getAllByRole('button', { name: 'Back to routines' }).length).toBeGreaterThan(0);
  });

  it('starts again with the resumed countdown', async () => {
    const task = toTask('bag', 'Pack gym bag', [5]);
    task.steps[0] = { ...task.steps[0]!, status: 'interrupted', timeSpentSeconds: 180 };
    task.status = 'started';
    await openMorningRun(task);

    expect(screen.getByRole('timer', { name: 'Time left' }).props.children).toBe('2:00');
  });
});

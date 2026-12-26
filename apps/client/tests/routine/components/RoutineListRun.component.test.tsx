import { screen, userEvent } from '@testing-library/react-native';

import { createRoutineClients, toRoutine, toTask } from '../../_fixtures/routine/routine-editor';
import { stopRun } from '../../_fixtures/routine-run/stop-run';
import { openTasks } from '../../_fixtures/task/task-routes';

describe('a run on the routines screen', () => {
  it('starts a routine from its row, and shows "Running" on that row only', async () => {
    const shower = toTask('shower', 'Shower', [5]);
    const read = toTask('read', 'Read', [20]);
    const morning = toRoutine('morning', 'Morning routine', [shower]);
    const evening = toRoutine('evening', 'Evening routine', [read]);
    const { clients } = createRoutineClients([morning, evening], [shower, read]);
    await openTasks(clients, '/routines');
    const user = userEvent.setup();

    await user.press(await screen.findByRole('button', { name: 'Start Morning routine' }));
    await screen.findByRole('button', { name: 'Pause' });
    await user.press(screen.getByRole('button', { name: 'Minimize routine' }));

    expect(await screen.findByRole('link', { name: 'Morning routine, Running' })).toBeOnTheScreen();
    expect(screen.getByRole('link', { name: 'Evening routine, 20 min' })).toBeOnTheScreen();
    await user.press(screen.getByRole('button', { name: 'Open the run of Morning routine' }));
    expect(await screen.findByRole('button', { name: 'Pause' })).toBeOnTheScreen();
  });

  it('shows "Paused" for a paused run, and resumes it from its row', async () => {
    const shower = toTask('shower', 'Shower', [5]);
    const morning = toRoutine('morning', 'Morning routine', [shower]);
    const { clients } = createRoutineClients([morning], [shower]);
    await openTasks(clients, '/routines');
    const user = userEvent.setup();

    await user.press(await screen.findByRole('button', { name: 'Start Morning routine' }));
    await user.press(await screen.findByRole('button', { name: 'Pause' }));
    await user.press(screen.getByRole('button', { name: 'Minimize routine' }));

    expect(await screen.findByRole('link', { name: 'Morning routine, Paused' })).toBeOnTheScreen();
    await user.press(screen.getByRole('button', { name: 'Resume Morning routine' }));
    expect(await screen.findByRole('button', { name: 'Pause' })).toBeOnTheScreen();
    expect(screen.queryByRole('button', { name: 'Stop' })).toBeNull();
  });

  it('starts a new run from the row and from the editor after the routine was stopped', async () => {
    const shower = toTask('shower', 'Shower', [5]);
    const morning = toRoutine('morning', 'Morning routine', [shower]);
    const { clients } = createRoutineClients([morning], [shower]);
    await openTasks(clients, '/routines');
    const user = userEvent.setup();
    await user.press(await screen.findByRole('button', { name: 'Start Morning routine' }));
    await stopRun(user, 'Morning routine');

    await user.press(await screen.findByRole('button', { name: 'Start Morning routine' }));
    await stopRun(user, 'Morning routine');
    await user.press(await screen.findByRole('link', { name: 'Morning routine, 5 min' }));
    await user.press(await screen.findByRole('button', { name: 'Start' }));

    expect(await screen.findByRole('button', { name: 'Pause' })).toBeOnTheScreen();
    expect(screen.queryByText('Morning routine stopped')).toBeNull();
  });
});

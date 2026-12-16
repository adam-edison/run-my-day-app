import { act, screen, userEvent } from '@testing-library/react-native';

import { ScreenWakeLockFake } from '../../_fakes/screen-wake-lock/screen-wake-lock.fake';
import { createRoutineClients, toRoutine, toTask } from '../../_fixtures/routine/routine-editor';
import { openTasks } from '../../_fixtures/task/task-routes';

describe('screen wake lock on the run screen', () => {
  it('keeps the screen on from the run start and lets it turn off when the run ends', async () => {
    const screenWakeLock = new ScreenWakeLockFake();
    const shower = toTask('shower', 'Shower', [5]);
    const { clients } = createRoutineClients(
      [toRoutine('morning', 'Morning routine', [shower])],
      [shower],
      { screenWakeLock }
    );
    await openTasks(clients, '/routines/morning/run');
    await screen.findByRole('button', { name: 'Done' });
    const eventsWhileRunning = [...screenWakeLock.events];

    await userEvent.setup().press(screen.getByRole('button', { name: 'Done' }));

    expect(await screen.findByText('Morning routine complete')).toBeOnTheScreen();
    expect({ eventsWhileRunning, eventsAtTheEnd: screenWakeLock.events }).toEqual({
      eventsWhileRunning: ['taken 1'],
      eventsAtTheEnd: ['taken 1', 'released 1'],
    });
  });

  it('lets the screen turn off when the run screen is left mid-run', async () => {
    const screenWakeLock = new ScreenWakeLockFake();
    const shower = toTask('shower', 'Shower', [5]);
    const { clients } = createRoutineClients(
      [toRoutine('morning', 'Morning routine', [shower])],
      [shower],
      { screenWakeLock }
    );
    await openTasks(clients, '/routines/morning/run');
    await screen.findByRole('button', { name: 'Done' });

    await userEvent.setup().press(screen.getByRole('button', { name: 'Back to routines' }));

    expect(await screen.findByText('Morning routine')).toBeOnTheScreen();
    expect(screenWakeLock.events).toEqual(['taken 1', 'released 1']);
  });

  it('keeps the screen on again when the page is shown again during the run', async () => {
    const screenWakeLock = new ScreenWakeLockFake();
    const shower = toTask('shower', 'Shower', [5]);
    const { clients } = createRoutineClients(
      [toRoutine('morning', 'Morning routine', [shower])],
      [shower],
      { screenWakeLock }
    );
    await openTasks(clients, '/routines/morning/run');
    await screen.findByRole('button', { name: 'Done' });

    await act(async () => screenWakeLock.showPage());

    expect(screenWakeLock.events).toEqual(['taken 1', 'taken 2', 'released 1']);
  });

  it('says the screen may turn off when the browser refuses, and stops saying it once a later try keeps it on', async () => {
    const screenWakeLock = new ScreenWakeLockFake(true);
    const shower = toTask('shower', 'Shower', [5]);
    const { clients } = createRoutineClients(
      [toRoutine('morning', 'Morning routine', [shower])],
      [shower],
      { screenWakeLock }
    );
    const message = 'The browser did not keep the screen on, so it may turn off during this run.';
    await openTasks(clients, '/routines/morning/run');

    expect(await screen.findByRole('alert')).toHaveTextContent(message);

    screenWakeLock.isRefusing = false;
    await act(async () => screenWakeLock.showPage());

    expect(screen.queryByText(message)).not.toBeOnTheScreen();
    expect(screenWakeLock.events).toEqual(['refused', 'taken 1']);
  });
});

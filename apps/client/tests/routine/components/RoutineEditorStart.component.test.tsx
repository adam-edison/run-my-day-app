import { act, screen, userEvent } from '@testing-library/react-native';

import { ClockClientFake } from '../../_fakes/clock/clock-client.fake';
import { createRoutineClients, toRoutine, toTask } from '../../_fixtures/routine/routine-editor';
import { openTasks } from '../../_fixtures/task/task-routes';

describe('starting a routine from its editor', () => {
  it('waits for the save of a new name, then opens the run', async () => {
    const shower = toTask('shower', 'Shower', [5]);
    const morning = toRoutine('morning', 'Morning', [shower]);
    const { clients, routineApi } = createRoutineClients([morning], [shower]);
    jest.useFakeTimers();
    await openTasks(clients, '/routines/morning');
    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });

    await user.type(await screen.findByDisplayValue('Morning'), ' routine');
    await user.press(screen.getByRole('button', { name: 'Start' }));
    expect(routineApi.savedRequests).toEqual([]);
    expect(screen.getByRole('button', { name: 'Start' })).toBeBusy();
    await act(() => jest.advanceTimersByTimeAsync(1000));

    expect(await screen.findByRole('button', { name: 'Pause' })).toBeOnTheScreen();
    expect(routineApi.savedRequests.at(-1)?.name).toBe('Morning routine');
    expect(screen).toHavePathname('/routines/morning/run');
  });

  it('turns Start off while the name is empty', async () => {
    const morning = toRoutine('morning', 'Morning', []);
    const { clients } = createRoutineClients([morning], []);
    await openTasks(clients, '/routines/morning');
    const user = userEvent.setup();

    await user.clear(await screen.findByDisplayValue('Morning'));

    expect(screen.getByRole('button', { name: 'Start' })).toBeDisabled();
  });

  it('shows Open while the routine runs, and Resume while it is paused', async () => {
    const shower = toTask('shower', 'Shower', [5]);
    const morning = toRoutine('morning', 'Morning', [shower]);
    const { clients } = createRoutineClients([morning], [shower]);
    await openTasks(clients, '/routines/morning');
    const user = userEvent.setup();

    await user.press(await screen.findByRole('button', { name: 'Start' }));
    await user.press(await screen.findByRole('button', { name: 'Minimize routine' }));
    await user.press(await screen.findByRole('button', { name: 'Open' }));
    await user.press(await screen.findByRole('button', { name: 'Pause' }));
    await user.press(screen.getByRole('button', { name: 'Minimize routine' }));
    await user.press(await screen.findByRole('button', { name: 'Resume' }));

    expect(await screen.findByRole('button', { name: 'Pause' })).toBeOnTheScreen();
  });

  it('shows the day of the last run, and stays the same after the routine is renamed', async () => {
    const morning = {
      ...toRoutine('morning', 'Morning', []),
      lastRunAt: '2026-12-15T15:00:00.000Z',
    };
    const clock = new ClockClientFake(new Date('2026-12-16T12:00:00.000Z'));
    const { clients } = createRoutineClients([morning], [], { clock });
    await openTasks(clients, '/routines/morning');
    const user = userEvent.setup();

    expect(await screen.findByLabelText('Last run, yesterday')).toBeOnTheScreen();
    await user.type(screen.getByDisplayValue('Morning'), ' routine');

    expect(screen.getByLabelText('Last run, yesterday')).toBeOnTheScreen();
  });
});

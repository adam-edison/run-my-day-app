import { screen, userEvent } from '@testing-library/react-native';

import {
  changeOnOtherDevice,
  openServerRun,
  readServerTask,
} from '../../_fixtures/routine-run/tabata-run';
import { morningId } from '../../_fixtures/routine-run/signed-in-run';
import { finishSteps, passSeconds, toRunTask } from '../../_fixtures/routine-run/timed-run';

beforeEach(() => {
  jest.useFakeTimers({ now: new Date('2026-12-16T12:00:00.000Z') });
});

afterEach(() => {
  jest.useRealTimers();
});

describe('the notices of a run whose tasks change on another device', () => {
  it('names a step that is deleted on another device, and keeps the name of the routine that is changed there', async () => {
    const user = userEvent.setup();
    const drinks = toRunTask('Drinks', [
      { title: 'Take vitamins', estimateSeconds: 60 },
      { title: 'Drink water', estimateSeconds: 60 },
    ]);
    const { server } = await openServerRun([drinks]);
    await passSeconds(1);

    await changeOnOtherDevice(server, 'Drinks', ({ steps }) => ({ steps: steps.slice(1) }));
    await server.routineApi.saveRoutine(
      { id: morningId, name: 'Renamed routine', entries: [{ taskId: drinks.id }] },
      new AbortController().signal
    );
    await finishSteps(user, 1);
    await passSeconds(1);

    expect(screen.getByRole('alert')).toHaveTextContent(
      '“Take vitamins” was not saved, because it or its task was deleted.'
    );
    expect(screen.getByRole('heading', { name: 'Morning routine' })).toBeOnTheScreen();

    await user.press(screen.getByRole('button', { name: 'OK' }));

    expect(screen.queryByRole('alert')).not.toBeOnTheScreen();

    await finishSteps(user, 1);
    await passSeconds(1);

    expect(screen.getByText('Morning routine complete')).toBeOnTheScreen();
    expect(readServerTask(server, 'Drinks')?.steps).toMatchObject([
      { title: 'Drink water', status: 'done' },
    ]);
  });

  it('shows one notice at a time with the end of the run when the last two tasks are archived', async () => {
    const user = userEvent.setup();
    const { server } = await openServerRun([toRunTask('Shower'), toRunTask('Stretch')]);
    await passSeconds(1);

    await changeOnOtherDevice(server, 'Shower', () => ({ status: 'archived' }));
    await changeOnOtherDevice(server, 'Stretch', () => ({ status: 'archived' }));
    await finishSteps(user, 2);
    await passSeconds(1);

    expect(screen.getByText('Morning routine complete')).toBeOnTheScreen();
    expect(screen.getByRole('alert')).toHaveTextContent(/^“Shower” was not saved/);

    await user.press(screen.getByRole('button', { name: 'OK' }));

    expect(screen.getByRole('alert')).toHaveTextContent(/^“Stretch” was not saved/);

    await user.press(screen.getByRole('button', { name: 'OK' }));

    expect(screen.queryByRole('alert')).not.toBeOnTheScreen();
  });
});

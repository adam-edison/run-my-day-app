import { screen, userEvent, within } from '@testing-library/react-native';
import { testRouter } from 'expo-router/testing-library';

import {
  getCurrentStep,
  getRunRows,
  openAppAgain,
  openRunRows,
  openTimedRun,
  passSeconds,
  toRunTask,
} from '../../_fixtures/routine-run/timed-run';
import { toRoutine } from '../../_fixtures/routine/routine-editor';
import { toTabataTask } from '../../_fixtures/task/tabata-task';

afterEach(() => {
  jest.useRealTimers();
});

describe('the page of steps while a run goes on', () => {
  it('opens only what holds the current step, with its loop and its time left', async () => {
    jest.useFakeTimers({ now: new Date('2026-12-21T12:00:00.000Z') });
    const user = userEvent.setup();
    const makeBed = toRunTask('Make bed', [
      { title: 'Straighten sheet', estimateSeconds: 60 },
      { title: 'Fold blanket', estimateSeconds: 180, loopCount: 2 },
    ]);
    const shower = toRunTask('Shower');
    await openTimedRun(
      [toRoutine('morning', 'Morning routine', [makeBed, shower])],
      [makeBed, shower]
    );
    await user.press(screen.getByRole('button', { name: 'Done' }));

    await openRunRows(user, 'Next Fold blanket');

    const rows = getRunRows();
    expect(screen).toHavePathname('/routines/morning/run/steps');
    expect(screen.getByRole('heading', { name: 'Step 2 of 4' })).toBeOnTheScreen();
    expect(rows).toHaveLength(4);
    expect(rows[0]).toHaveTextContent('Make bed2 steps7 min');
    expect(within(rows[0]!).queryByRole('button')).not.toBeOnTheScreen();
    expect(rows[1]).toHaveTextContent(/^Straighten sheet/);
    expect(within(rows[1]!).getByLabelText('Done')).toBeOnTheScreen();
    expect(rows[2]).toHaveTextContent('Fold blanketloop 1 of 23:00 left');
    expect(rows.map(row => row.props['aria-current'])).toEqual([
      undefined,
      undefined,
      'step',
      undefined,
    ]);
  });

  it('moves on when a step runs out, and returns to the run with its back button and with Back', async () => {
    jest.useFakeTimers({ now: new Date('2026-12-21T12:00:00.000Z') });
    const user = userEvent.setup();
    const makeBed = toRunTask('Make bed', [
      { title: 'Fold blanket', estimateSeconds: 60, loopCount: 2 },
    ]);
    const shower = toRunTask('Shower');
    const read = toRunTask('Read');
    const tasks = [makeBed, shower, read];
    await openTimedRun([toRoutine('morning', 'Morning routine', tasks)], tasks);
    await openRunRows(user, 'Next Fold blanket');
    const steps = within(screen.getByLabelText('Steps in this run'));

    await passSeconds(61);

    expect(screen.getByRole('heading', { name: 'Step 2 of 4' })).toBeOnTheScreen();
    expect(steps.getByText('loop 2 of 2')).toBeOnTheScreen();

    await passSeconds(60);

    const rows = getRunRows();
    expect(screen.getByRole('heading', { name: 'Step 3 of 4' })).toBeOnTheScreen();
    expect(within(rows[0]!).getByLabelText('Done')).toBeOnTheScreen();
    expect(rows.map(row => row.props['aria-current'])).toEqual([
      undefined,
      undefined,
      'step',
      undefined,
    ]);

    await user.press(screen.getByRole('button', { name: 'Back' }));

    expect(getCurrentStep().getByRole('heading', { name: 'Shower' })).toBeOnTheScreen();

    await openRunRows(user, 'Next Read');
    await testRouter.back('/routines/morning/run');

    expect(getCurrentStep().getByRole('heading', { name: 'Shower' })).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: 'Pause' })).toBeOnTheScreen();
  });

  it('opens and closes a later task with its groups', async () => {
    const user = userEvent.setup();
    const shower = toRunTask('Shower');
    const tabata = toTabataTask(true);
    await openTimedRun(
      [toRoutine('morning', 'Morning routine', [shower, tabata])],
      [shower, tabata]
    );
    await openRunRows(user, 'Next Work');
    const steps = within(screen.getByLabelText('Steps in this run'));
    const row = steps.getByRole('button', { name: /Tabata/ });
    expect(row).toBeCollapsed();

    await user.press(row);

    expect(steps.getByRole('button', { name: /Tabata/ })).toBeExpanded();
    expect(getRunRows()).toHaveLength(5);
    expect(steps.getByText('8 loops')).toBeOnTheScreen();
    expect(steps.getByText('Set break')).toBeOnTheScreen();

    await user.press(steps.getByRole('button', { name: /Tabata/ }));

    expect(getRunRows()).toHaveLength(3);
  });

  it('opens and closes a routine inside the routine', async () => {
    const user = userEvent.setup();
    const makeBed = toRunTask('Make bed');
    const dishes = toRunTask('Dishes');
    const counter = toRunTask('Wipe counter');
    const kitchen = toRoutine('kitchen', 'Kitchen routine', [dishes, counter]);
    const morning = toRoutine('morning', 'Morning routine', [makeBed, kitchen]);
    await openTimedRun([morning, kitchen], [makeBed, dishes, counter]);
    await openRunRows(user, 'Next Dishes');
    const steps = within(screen.getByLabelText('Steps in this run'));
    expect(getRunRows()).toHaveLength(3);
    expect(steps.queryByText('Dishes')).not.toBeOnTheScreen();

    await user.press(steps.getByRole('button', { name: /Kitchen routine/ }));

    expect(getRunRows()).toHaveLength(5);
    expect(steps.getByText('Dishes')).toBeOnTheScreen();
    expect(steps.getByText('Wipe counter')).toBeOnTheScreen();

    await user.press(steps.getByRole('button', { name: /Kitchen routine/ }));

    expect(getRunRows()).toHaveLength(3);
  });

  it('continues when the app opens again on it, and shows the end of the run', async () => {
    jest.useFakeTimers({ now: new Date('2026-12-21T12:00:00.000Z') });
    const user = userEvent.setup();
    const shower = toRunTask('Shower', [{ title: 'Shower', estimateSeconds: 90 }]);
    const { clients } = await openTimedRun(
      [toRoutine('morning', 'Morning routine', [shower])],
      [shower]
    );
    await passSeconds(60);

    await openAppAgain(clients, '/routines/morning/run/steps');

    const steps = within(await screen.findByLabelText('Steps in this run'));
    expect(screen.getByRole('heading', { name: 'Step 1 of 1' })).toBeOnTheScreen();
    expect(steps.getByText('0:30 left')).toBeOnTheScreen();

    await user.press(screen.getByRole('button', { name: 'Back' }));

    expect(await screen.findByRole('timer', { name: 'Time left' })).toHaveTextContent('0:30');

    await openRunRows(user, 'All steps');
    await passSeconds(30);

    expect(screen.getByText('Morning routine complete')).toBeOnTheScreen();

    await openAppAgain(clients, '/routines/morning/run/steps');

    expect(await screen.findByText('Start a routine from the Routines page.')).toBeOnTheScreen();

    await user.press(screen.getByRole('button', { name: 'Back to routines' }));

    expect(await screen.findByRole('tab', { name: 'Routines' })).toBeSelected();
    expect(screen.queryByRole('link', { name: /^Open the run of / })).not.toBeOnTheScreen();
  });
});

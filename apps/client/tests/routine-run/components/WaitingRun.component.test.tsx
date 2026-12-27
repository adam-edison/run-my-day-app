import { screen, userEvent, within } from '@testing-library/react-native';
import { testRouter } from 'expo-router/testing-library';

import {
  finishSteps,
  getCurrentStep,
  getRunRows,
  getTimeLeft,
  openPauseWindow,
  openRunRows,
  openTimedRun,
  passSeconds,
  readRow,
  toRunTask,
} from '../../_fixtures/routine-run/timed-run';
import { toRoutine } from '../../_fixtures/routine/routine-editor';

beforeEach(() => {
  jest.useFakeTimers({ now: new Date('2026-12-16T20:00:00.000Z') });
});

afterEach(() => {
  jest.useRealTimers();
});

describe('starting Bedtime while Cleaning runs', () => {
  it('runs Bedtime with Cleaning paused below it, and switches the two with Resume', async () => {
    const user = userEvent.setup();
    const sweep = toRunTask('Sweep floor');
    const brush = toRunTask('Brush teeth');
    await openTimedRun(
      [toRoutine('cleaning', 'Cleaning', [sweep]), toRoutine('bedtime', 'Bedtime', [brush])],
      [sweep, brush]
    );
    await passSeconds(60);
    await testRouter.push('/routines');

    await user.press(await screen.findByRole('button', { name: 'Start Bedtime' }));

    expect(await screen.findByRole('heading', { name: 'Bedtime' })).toBeOnTheScreen();
    expect(getCurrentStep().getByRole('heading', { name: 'Brush teeth' })).toBeOnTheScreen();
    expect(screen.getByLabelText('Paused Cleaning')).toHaveTextContent('PausedCleaningResume');

    await passSeconds(120);
    await user.press(screen.getByRole('button', { name: 'Resume Cleaning' }));

    expect(screen.getByRole('heading', { name: 'Cleaning' })).toBeOnTheScreen();
    expect(getCurrentStep().getByRole('heading', { name: 'Sweep floor' })).toBeOnTheScreen();
    expect(getTimeLeft()).toHaveTextContent(/^(4:00|3:59)$/);
    expect(screen.getByRole('button', { name: 'Pause' })).toBeOnTheScreen();
    expect(screen.getByLabelText('Paused Bedtime')).toBeOnTheScreen();
  });

  it('goes back to Cleaning, still paused, and says that it is waiting when Bedtime is complete', async () => {
    const user = userEvent.setup();
    const sweep = toRunTask('Sweep floor');
    const brush = toRunTask('Brush teeth');
    await openTimedRun(
      [toRoutine('cleaning', 'Cleaning', [sweep]), toRoutine('bedtime', 'Bedtime', [brush])],
      [sweep, brush]
    );
    await testRouter.push('/routines');
    await user.press(await screen.findByRole('button', { name: 'Start Bedtime' }));
    await screen.findByLabelText('Paused Cleaning');

    await finishSteps(user, 1);

    expect(screen.getByText('Bedtime complete. Cleaning is waiting.')).toBeOnTheScreen();
    expect(screen.getByRole('heading', { name: 'Cleaning' })).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: 'Resume' })).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: 'Stop' })).toBeOnTheScreen();
    expect(screen.queryByLabelText('Paused Cleaning')).not.toBeOnTheScreen();

    await user.press(screen.getByRole('button', { name: 'Resume' }));

    expect(screen.queryByText('Bedtime complete. Cleaning is waiting.')).not.toBeOnTheScreen();
    expect(screen.getByRole('button', { name: 'Pause' })).toBeOnTheScreen();

    await finishSteps(user, 1);

    expect(await screen.findByText('Cleaning complete')).toBeOnTheScreen();
  });

  it('closes the question after Bedtime is stopped, and leaves Cleaning paused', async () => {
    const user = userEvent.setup();
    const sweep = toRunTask('Sweep floor');
    const brush = toRunTask('Brush teeth');
    await openTimedRun(
      [toRoutine('cleaning', 'Cleaning', [sweep]), toRoutine('bedtime', 'Bedtime', [brush])],
      [sweep, brush]
    );
    await testRouter.push('/routines');
    await user.press(await screen.findByRole('button', { name: 'Start Bedtime' }));
    await screen.findByLabelText('Paused Cleaning');
    await user.press(screen.getByRole('button', { name: 'Pause' }));
    await user.press(screen.getByRole('button', { name: 'Stop' }));

    const question = within(screen.getByLabelText('Stop Bedtime?'));
    await user.press(question.getByRole('button', { name: 'Stop' }));

    expect(screen.getByText('Bedtime stopped. Cleaning is waiting.')).toBeOnTheScreen();
    expect(screen.getByRole('heading', { name: 'Cleaning' })).toBeOnTheScreen();
    expect(screen.queryByLabelText('Stop Cleaning?')).not.toBeOnTheScreen();
    expect(screen.getByRole('button', { name: 'Resume' })).toBeOnTheScreen();
  });

  it('closes the pause window of Bedtime when its last step ends', async () => {
    const user = userEvent.setup();
    const sweep = toRunTask('Sweep floor');
    const brush = toRunTask('Brush teeth');
    await openTimedRun(
      [toRoutine('cleaning', 'Cleaning', [sweep]), toRoutine('bedtime', 'Bedtime', [brush])],
      [sweep, brush]
    );
    await testRouter.push('/routines');
    await user.press(await screen.findByRole('button', { name: 'Start Bedtime' }));
    await screen.findByLabelText('Paused Cleaning');
    await openPauseWindow(user);

    await passSeconds(301);

    expect(screen.getByRole('heading', { name: 'Cleaning' })).toBeOnTheScreen();
    expect(screen.queryByLabelText('Pause for')).not.toBeOnTheScreen();
  });

  it('shows the steps of Cleaning on the page of steps when the last step of Bedtime ends', async () => {
    const user = userEvent.setup();
    const sweep = toRunTask('Sweep floor');
    const brush = toRunTask('Brush teeth');
    await openTimedRun(
      [toRoutine('cleaning', 'Cleaning', [sweep]), toRoutine('bedtime', 'Bedtime', [brush])],
      [sweep, brush]
    );
    await testRouter.push('/routines');
    await user.press(await screen.findByRole('button', { name: 'Start Bedtime' }));
    await screen.findByLabelText('Paused Cleaning');
    await openRunRows(user, 'All steps');
    const during = getRunRows().map(readRow).join();

    await passSeconds(301);
    const after = getRunRows().map(readRow).join();

    expect(during).toContain('Brush teeth');
    expect(after).toContain('Sweep floor');
    expect(after).not.toContain('Brush teeth');
    expect(screen.getByText('Bedtime complete. Cleaning is waiting.')).toBeOnTheScreen();
  });

  it('says on the Tasks page that Cleaning is waiting, until the message is closed', async () => {
    const user = userEvent.setup();
    const sweep = toRunTask('Sweep floor');
    const brush = toRunTask('Brush teeth');
    await openTimedRun(
      [toRoutine('cleaning', 'Cleaning', [sweep]), toRoutine('bedtime', 'Bedtime', [brush])],
      [sweep, brush]
    );
    await testRouter.push('/routines');
    await user.press(await screen.findByRole('button', { name: 'Start Bedtime' }));
    await screen.findByLabelText('Paused Cleaning');
    await testRouter.push('/tasks');

    await passSeconds(301);

    expect(screen.getByText('Bedtime complete. Cleaning is waiting.')).toBeOnTheScreen();
    expect(
      screen.getByRole('link', { name: 'Open the run of Cleaning, Sweep floor, paused' })
    ).toBeOnTheScreen();

    await user.press(screen.getByRole('button', { name: 'Close' }));

    expect(screen.queryByText('Bedtime complete. Cleaning is waiting.')).not.toBeOnTheScreen();
  });

  it('shows two paused routines on the Routines page, and resumes the one you press', async () => {
    const user = userEvent.setup();
    const sweep = toRunTask('Sweep floor');
    const brush = toRunTask('Brush teeth');
    const stretch = toRunTask('Touch toes');
    await openTimedRun(
      [
        toRoutine('cleaning', 'Cleaning', [sweep]),
        toRoutine('bedtime', 'Bedtime', [brush]),
        toRoutine('stretch', 'Stretch', [stretch]),
      ],
      [sweep, brush, stretch]
    );
    await testRouter.push('/routines');
    await user.press(await screen.findByRole('button', { name: 'Start Bedtime' }));
    await screen.findByLabelText('Paused Cleaning');
    await testRouter.push('/routines');
    await user.press(await screen.findByRole('button', { name: 'Start Stretch' }));
    await screen.findByLabelText('Paused Bedtime');

    await testRouter.push('/routines');

    expect(await screen.findByRole('link', { name: 'Cleaning, Paused' })).toBeOnTheScreen();
    expect(screen.getByRole('link', { name: 'Bedtime, Paused' })).toBeOnTheScreen();
    expect(screen.getByRole('link', { name: 'Stretch, Running' })).toBeOnTheScreen();

    await user.press(screen.getByRole('button', { name: 'Resume Cleaning' }));

    expect(getCurrentStep().getByRole('heading', { name: 'Sweep floor' })).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: 'Pause' })).toBeOnTheScreen();
    expect(screen.getByLabelText('Paused Stretch')).toBeOnTheScreen();
  });

  it('keeps Cleaning running and says why when Bedtime has nothing to play', async () => {
    const user = userEvent.setup();
    const sweep = toRunTask('Sweep floor');
    await openTimedRun(
      [toRoutine('cleaning', 'Cleaning', [sweep]), toRoutine('bedtime', 'Bedtime', [])],
      [sweep]
    );
    await testRouter.push('/routines');

    await user.press(await screen.findByRole('button', { name: 'Start Bedtime' }));

    expect(await screen.findByText('No task in Bedtime plays now.')).toBeOnTheScreen();
    expect(getCurrentStep().getByRole('heading', { name: 'Sweep floor' })).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: 'Pause' })).toBeOnTheScreen();
    expect(screen.queryByLabelText('Paused Cleaning')).not.toBeOnTheScreen();
  });
});

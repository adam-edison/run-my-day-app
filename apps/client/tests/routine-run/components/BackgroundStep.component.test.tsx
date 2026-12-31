import { screen, userEvent, within } from '@testing-library/react-native';
import { testRouter } from 'expo-router/testing-library';

import {
  getBackgroundLine,
  getWaitingSheet,
  openWashRun,
} from '../../_fixtures/routine-run/background-run';
import {
  getCurrentStep,
  getRunRows,
  getTimeLeft,
  openAppAgain,
  openRunRows,
  passSeconds,
  readRow,
  stopPausedRun,
} from '../../_fixtures/routine-run/timed-run';

beforeEach(() => {
  jest.useFakeTimers({ now: new Date('2026-12-16T20:00:00.000Z') });
});

afterEach(() => {
  jest.useRealTimers();
});

describe('a step that runs in the background', () => {
  it('shows Wash with its time left above Next while Vacuum runs', async () => {
    await openWashRun(150);

    expect(getCurrentStep().getByRole('heading', { name: 'Vacuum' })).toBeOnTheScreen();
    expect(getTimeLeft()).toHaveTextContent('2:30');
    expect(getBackgroundLine()).toHaveTextContent('BackgroundWash2:00');
    expect(screen.getByRole('button', { name: 'Next Load dryer' })).toBeOnTheScreen();

    await passSeconds(30);

    expect(getBackgroundLine()).toHaveTextContent('BackgroundWash1:30');
  });

  it('adds a minute to Wash in the Waiting sheet, and leaves the time of Vacuum as it is', async () => {
    const user = userEvent.setup();
    await openWashRun(150);

    await user.press(getBackgroundLine());
    await user.press(getWaitingSheet().getByRole('button', { name: 'Add 1 min to Wash' }));

    expect(getWaitingSheet().getByText('3 min left')).toBeOnTheScreen();
    await user.press(getWaitingSheet().getByRole('button', { name: 'Close Waiting' }));
    expect(getBackgroundLine()).toHaveTextContent('BackgroundWash3:00');
    expect(getTimeLeft()).toHaveTextContent('2:30');
  });

  it('waits for Wash without Pause, and then says "Resuming Laundry" above Load dryer', async () => {
    const user = userEvent.setup();
    await openWashRun(60);

    await passSeconds(60);

    const waiting = within(screen.getByLabelText('Waiting'));
    expect(waiting.getByRole('heading', { name: 'Wash' })).toBeOnTheScreen();
    expect(waiting.getByText('Running in the background')).toBeOnTheScreen();
    expect(getTimeLeft()).toHaveTextContent('1:00');
    expect(waiting.getByRole('button', { name: 'Done' })).toBeOnTheScreen();
    expect(waiting.getByRole('button', { name: 'Skip' })).toBeOnTheScreen();
    expect(waiting.getByRole('button', { name: 'Open the step' })).toBeOnTheScreen();
    expect(screen.queryByRole('button', { name: 'Pause' })).not.toBeOnTheScreen();
    expect(screen.queryByRole('button', { name: /^Background, / })).not.toBeOnTheScreen();
    expect(screen.getByRole('button', { name: 'Next Load dryer' })).toBeOnTheScreen();

    await user.press(screen.getByRole('button', { name: 'Add 1 min' }));
    expect(getTimeLeft()).toHaveTextContent('2:00');
    await passSeconds(120);

    expect(getCurrentStep().getByRole('heading', { name: 'Load dryer' })).toBeOnTheScreen();
    expect(getCurrentStep().getByText('Resuming Laundry')).toBeOnTheScreen();
    expect(screen.getByRole('heading', { name: 'Housework' })).toBeOnTheScreen();
  });

  it('starts Load dryer at once when you mark Wash done while the run waits', async () => {
    const user = userEvent.setup();
    await openWashRun(60);
    await passSeconds(60);

    await user.press(screen.getByRole('button', { name: 'Done' }));

    expect(getCurrentStep().getByRole('heading', { name: 'Load dryer' })).toBeOnTheScreen();
    expect(getTimeLeft()).toHaveTextContent('1:00');
  });

  it('starts Load dryer at once when you skip Wash while the run waits', async () => {
    const user = userEvent.setup();
    await openWashRun(60);
    await passSeconds(60);

    await user.press(screen.getByRole('button', { name: 'Skip' }));

    expect(getCurrentStep().getByRole('heading', { name: 'Load dryer' })).toBeOnTheScreen();
  });

  it('ends Housework when you skip the whole task from the menu, which has no pause', async () => {
    const user = userEvent.setup();
    await openWashRun(60);
    await passSeconds(60);

    await user.press(screen.getByRole('button', { name: 'More' }));
    const skipTask = await screen.findByRole('menuitem', { name: 'Skip the whole task' });
    expect(screen.queryByRole('menuitem', { name: 'Pause for a set time' })).not.toBeOnTheScreen();
    await user.press(skipTask);

    expect(await screen.findByRole('heading', { name: 'Housework complete' })).toBeOnTheScreen();
  });

  it('shows the time left of Wash in the list of steps of the run', async () => {
    const user = userEvent.setup();
    await openWashRun(150);

    await openRunRows(user, 'Next Load dryer');

    expect(getRunRows().map(readRow)).toEqual([
      'Laundry3 steps3 min 10 s',
      'Load washer10 s',
      'Wash2:00 left',
      'Load dryer1 min',
      'Vacuum1 step2 min 30 s',
      'Vacuum2:30 left',
    ]);
    expect(screen.getByRole('heading', { name: 'Step 3 of 4' })).toBeOnTheScreen();
  });

  it('shows Wash in the run bar while Housework waits', async () => {
    await openWashRun(60);
    await passSeconds(60);

    await testRouter.push('/tasks');

    expect(
      screen.getByRole('link', { name: 'Open the run of Housework, Wash, 1 minute left' })
    ).toBeOnTheScreen();
  });

  it('counts Wash by the clock while the app is closed', async () => {
    const { clients } = await openWashRun(150);

    await openAppAgain(clients, '/routines/housework/run');
    await screen.findByLabelText('Current step');
    await passSeconds(20);

    expect(getBackgroundLine()).toHaveTextContent('BackgroundWash1:40');
  });

  it('still waits for Wash after you close and open the app', async () => {
    const { clients } = await openWashRun(60);
    await passSeconds(60);

    await openAppAgain(clients, '/routines/housework/run');
    const waiting = within(await screen.findByLabelText('Waiting'));

    expect(waiting.getByRole('heading', { name: 'Wash' })).toBeOnTheScreen();
    expect(waiting.getByRole('button', { name: 'Done' })).toBeOnTheScreen();
    expect(getTimeLeft()).toHaveTextContent(/^(1:00|0:59)$/);
  });

  it('starts Load dryer when Wash ends after you stop Housework', async () => {
    const user = userEvent.setup();
    await openWashRun(150);
    await user.press(screen.getByRole('button', { name: 'Pause' }));
    await stopPausedRun(user, 'Housework');
    await testRouter.push('/tasks');

    await passSeconds(120);

    expect(
      screen.getByRole('link', { name: 'Open the run of Housework, Load dryer, 1 minute left' })
    ).toBeOnTheScreen();
  });
});

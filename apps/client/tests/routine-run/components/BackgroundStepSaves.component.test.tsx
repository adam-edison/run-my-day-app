import { act, screen, userEvent } from '@testing-library/react-native';

import {
  getBackgroundLine,
  getWaitingSheet,
  toSavedLaundry,
} from '../../_fixtures/routine-run/background-run';
import { toOneMinuteTask } from '../../_fixtures/routine-run/signed-in-run';
import { openServerRun, readStepRuns } from '../../_fixtures/routine-run/tabata-run';
import { finishSteps, getCurrentStep, passSeconds } from '../../_fixtures/routine-run/timed-run';

beforeEach(() => {
  jest.useFakeTimers({ now: new Date('2026-12-16T12:00:00.000Z') });
});

afterEach(() => {
  jest.useRealTimers();
});

describe('what the server keeps of a step in the background that you end', () => {
  it('saves Wash as done when the connection is back', async () => {
    const user = userEvent.setup();
    const { server } = await openServerRun([toSavedLaundry(), toOneMinuteTask(3, 'Vacuum')]);
    await passSeconds(20);
    await act(async () => server.connectionEvents.change(false));

    await user.press(getBackgroundLine());
    await user.press(getWaitingSheet().getByRole('button', { name: 'Mark Wash done' }));
    await passSeconds(1);

    expect(server.taskApi.tasks[0]?.steps[0]?.status).toBe('ready');

    await act(async () => server.connectionEvents.change(true));
    await passSeconds(5);

    expect(server.taskApi.tasks[0]?.steps[0]?.status).toBe('done');
    expect(getCurrentStep().getByRole('heading', { name: 'Vacuum' })).toBeOnTheScreen();
  });

  it('plays Wash again in the next run after you skipped it', async () => {
    const user = userEvent.setup();
    const { server } = await openServerRun([toSavedLaundry(), toOneMinuteTask(3, 'Vacuum')]);
    await passSeconds(20);

    await user.press(getBackgroundLine());
    await user.press(getWaitingSheet().getByRole('button', { name: 'Skip Wash' }));
    await finishSteps(user, 2);
    await passSeconds(1);

    expect(readStepRuns(server)).toEqual([
      { outcome: 'complete', steps: ['Wash skipped', 'Vacuum done', 'Load dryer done'] },
    ]);
    expect(server.taskApi.tasks[0]?.steps.map(step => step.status)).toEqual(['ready', 'done']);

    await user.press(screen.getByRole('button', { name: 'Back to routines' }));
    await user.press(await screen.findByRole('button', { name: 'Start Morning routine' }));

    expect(await screen.findByLabelText('Waiting')).toBeOnTheScreen();
    expect(screen.getByRole('heading', { name: 'Wash' })).toBeOnTheScreen();
  });
});

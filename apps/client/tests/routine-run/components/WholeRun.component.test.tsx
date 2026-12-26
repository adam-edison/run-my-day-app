import { screen, userEvent } from '@testing-library/react-native';

import { RunLogApiFake } from '../../_fakes/routine-run/run-log-api.fake';
import {
  finishSteps,
  getCurrentStep,
  getRunRows,
  getTimeLeft,
  openRunRows,
  openTimedRun,
  passSeconds,
  readRow,
  startAgain,
  stopPausedRun,
  toRunTask,
} from '../../_fixtures/routine-run/timed-run';
import { toRoutine } from '../../_fixtures/routine/routine-editor';
import { openAddWindow } from '../../_fixtures/task/add-window';
import { toWorkoutTask } from '../../_fixtures/task/workout-task';

beforeEach(() => {
  jest.useFakeTimers({ now: new Date('2026-12-21T12:00:00.000Z') });
});

afterEach(() => {
  jest.useRealTimers();
});

describe('a run from its first step to its end', () => {
  it('shows the parts of the run screen and each task on the page of steps, and goes on while a task is added', async () => {
    const user = userEvent.setup();
    const wakeUp = toRunTask('Wake up', [
      { title: 'Drink water', estimateSeconds: 60, waitForDone: true },
      { title: 'Open curtains', estimateSeconds: 60, waitForDone: true },
    ]);
    const workout = toWorkoutTask();
    const breakfast = toRunTask('Breakfast', [
      { title: 'Eat', estimateSeconds: 600, waitForDone: true },
    ]);
    const tasks = [wakeUp, workout, breakfast];
    await openTimedRun([toRoutine('morning', 'Morning routine', tasks)], tasks);

    expect(screen.getByRole('heading', { name: 'Morning routine' })).toBeOnTheScreen();
    expect(screen.getByText('ends 07:20')).toBeOnTheScreen();
    expect(getCurrentStep().getByRole('heading', { name: 'Drink water' })).toBeOnTheScreen();
    expect(screen.queryByRole('progressbar')).not.toBeOnTheScreen();

    await openRunRows(user, 'Next Open curtains');

    expect(screen.getByRole('heading', { name: 'Step 1 of 10' })).toBeOnTheScreen();
    expect(getRunRows().map(readRow)).toEqual([
      'Wake up2 steps2 min',
      'Drink water1:00 left',
      'Open curtains1 min',
      'Morning workout3 steps8 min',
      'Breakfast1 step10 min',
    ]);

    await user.press(screen.getByRole('button', { name: /^Morning workout/ }));

    expect(getRunRows().map(readRow).slice(4, 6)).toEqual(['Warm up2 min', 'Set3 loops6 min']);

    await user.press(screen.getByRole('button', { name: 'Back' }));
    await finishSteps(user, 2);
    await openRunRows(user, 'Next Squats');

    expect(getRunRows().map(readRow)).toEqual([
      'Wake up2 steps2 min',
      'Morning workout3 steps8 min',
      'Warm up2:00 left',
      'Set3 loops6 min',
      'Squats1 min 30 s',
      'Rest30 s',
      'Breakfast1 step10 min',
    ]);

    await user.press(screen.getByRole('button', { name: 'Back' }));
    await finishSteps(user, 1);

    expect(getCurrentStep().getByRole('heading', { name: 'Squats' })).toBeOnTheScreen();
    expect(getCurrentStep().getByLabelText('Set 1 of 3')).toBeOnTheScreen();

    await user.press(screen.getByRole('button', { name: 'Minimize routine' }));
    await user.press(screen.getByRole('tab', { name: 'Tasks' }));
    const title = await openAddWindow(user);
    await passSeconds(10);
    await user.type(title, 'Call the dentist', { submitEditing: true });

    expect(await screen.findByRole('link', { name: /^Call the dentist/ })).toBeOnTheScreen();
    expect(screen.getByRole('link', { name: /^Open the run of / })).toHaveTextContent(
      /^Squats1:(20|19)$/
    );

    await user.press(screen.getByRole('link', { name: /^Open the run of / }));
    await finishSteps(user, 6);

    expect(getCurrentStep().getByRole('heading', { name: 'Eat' })).toBeOnTheScreen();

    await openRunRows(user, 'All steps');

    expect(screen.getByRole('heading', { name: 'Step 10 of 10' })).toBeOnTheScreen();

    await user.press(screen.getByRole('button', { name: 'Back' }));
    await finishSteps(user, 1);

    expect(await screen.findByText('Morning routine complete')).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: 'Back to routines' })).toBeOnTheScreen();
  });

  it('ends earlier when a step is done early, and shows no end time once the run is complete', async () => {
    const user = userEvent.setup();
    const tasks = [toRunTask('Make bed'), toRunTask('Shower'), toRunTask('Get dressed')];
    await openTimedRun([toRoutine('morning', 'Morning routine', tasks)], tasks);
    await passSeconds(30);

    expect(screen.getByText('ends 07:15')).toBeOnTheScreen();

    await passSeconds(60);
    await user.press(screen.getByRole('button', { name: 'Done' }));

    expect(getTimeLeft()).toHaveTextContent('5:00');
    expect(screen.getByText('ends 07:11')).toBeOnTheScreen();

    await passSeconds(301);

    expect(getCurrentStep().getByRole('heading', { name: 'Get dressed' })).toBeOnTheScreen();
    expect(screen.getByText('ends 07:11')).toBeOnTheScreen();

    await user.press(screen.getByRole('button', { name: 'Done' }));

    expect(await screen.findByText('Morning routine complete')).toBeOnTheScreen();
    expect(screen.queryByText(/^ends /)).not.toBeOnTheScreen();
  });

  it('starts the stopped step over in the next run, counts no paused time, and records both runs', async () => {
    const user = userEvent.setup();
    const tasks = [toRunTask('Shower'), toRunTask('Pack gym bag'), toRunTask('Vitamins')];
    const runLogApi = new RunLogApiFake();
    const recordRunEnd = jest.spyOn(runLogApi, 'recordRunEnd');
    const morning = toRoutine('morning', 'Morning routine', tasks);
    const { taskApi } = await openTimedRun([morning], tasks, runLogApi);
    await user.press(screen.getByRole('button', { name: 'Done' }));
    await passSeconds(180);
    await user.press(screen.getByRole('button', { name: 'Pause' }));
    await passSeconds(600);

    expect(getTimeLeft()).toHaveTextContent(/^(2:00|1:59)$/);
    expect(screen.getByText('ends 07:20')).toBeOnTheScreen();

    await stopPausedRun(user, 'Morning routine');

    expect(taskApi.tasks.map(task => task.status)).toEqual(['done', 'ready', 'ready']);

    await startAgain(user, 'Morning routine');

    expect(getCurrentStep().getByRole('heading', { name: 'Pack gym bag' })).toBeOnTheScreen();
    expect(getTimeLeft()).toHaveTextContent('5:00');

    await passSeconds(30);
    await user.press(screen.getByRole('button', { name: 'Pause' }));
    await passSeconds(300);
    await user.press(screen.getByRole('button', { name: 'Resume' }));

    expect(getTimeLeft()).toHaveTextContent(/^4:(30|29)$/);

    await finishSteps(user, 2);

    expect(await screen.findByText('Morning routine complete')).toBeOnTheScreen();
    expect(taskApi.tasks.map(task => task.status)).toEqual(['done', 'done', 'done']);
    expect(recordRunEnd.mock.calls).toMatchObject([
      [
        {
          outcome: 'incomplete',
          stepRuns: [
            { taskId: 'Shower', outcome: 'done' },
            { taskId: 'Pack gym bag', outcome: 'interrupted', realSeconds: 180 },
          ],
        },
      ],
      [
        {
          outcome: 'complete',
          stepRuns: [
            { taskId: 'Pack gym bag', outcome: 'done', realSeconds: 30 },
            { taskId: 'Vitamins', outcome: 'done' },
          ],
        },
      ],
    ]);
  });
});

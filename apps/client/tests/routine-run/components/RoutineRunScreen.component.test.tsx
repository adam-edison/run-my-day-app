import { screen, userEvent } from '@testing-library/react-native';

import { TaskApiFake } from '../../_fakes/task/task-api.fake';
import { FailingRoutineLoadApiFake } from '../../_fakes/routine/failing-routine-load-api.fake';
import { createAppClientsFake } from '../../_fixtures/app-clients.fake';
import { getCurrentStep, openTimedRun, toRunTask } from '../../_fixtures/routine-run/timed-run';
import { toRoutine } from '../../_fixtures/routine/routine-editor';
import { openTasks } from '../../_fixtures/task/task-routes';

afterEach(() => {
  jest.useRealTimers();
});

describe('what a run plays', () => {
  it('passes over a Canceled task and a task due in two days, and moves the due date of an overdue weekly task past today', async () => {
    jest.useFakeTimers({ now: new Date('2026-12-18T12:00:00.000Z') });
    const user = userEvent.setup();
    const vitamins = { ...toRunTask('Vitamins'), status: 'canceled' as const };
    const stretch = {
      ...toRunTask('Stretch'),
      due: { date: '2026-12-20', time: null, isOptional: false },
    };
    const plants = {
      ...toRunTask('Water plants'),
      due: { date: '2026-12-17', time: null, isOptional: false },
      repeat: {
        type: 'dueDates' as const,
        ifMissed: 'oweAll' as const,
        rule: { frequency: 'daily' as const, interval: 7, skipWeekends: false },
        ends: { type: 'never' as const },
      },
    };
    const tasks = [vitamins, stretch, plants];
    const { taskApi } = await openTimedRun([toRoutine('evening', 'Evening routine', tasks)], tasks);

    expect(getCurrentStep().getByText('Water plants')).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: 'All steps' })).toBeOnTheScreen();

    await user.press(screen.getByRole('button', { name: 'Done' }));

    expect(await screen.findByText('Evening routine complete')).toBeOnTheScreen();
    expect(taskApi.tasks[2]).toMatchObject({ status: 'ready', due: { date: '2026-12-24' } });
    expect(taskApi.tasks[2]?.steps[0]?.timeSpentSeconds).toBeNull();

    await user.press(screen.getByRole('button', { name: 'Back to routines' }));
    await user.press(await screen.findByRole('button', { name: 'Start Evening routine' }));

    expect(await screen.findByText('No task in this routine plays now.')).toBeOnTheScreen();
  });

  it('plays the tasks of a routine inside the routine in their place, and names the next step', async () => {
    const user = userEvent.setup();
    const makeBed = toRunTask('Make bed');
    const dishes = toRunTask('Dishes');
    const counter = toRunTask('Wipe counter');
    const shower = toRunTask('Shower');
    const kitchen = toRoutine('kitchen', 'Kitchen routine', [dishes, counter]);
    const morning = toRoutine('morning', 'Morning routine', [makeBed, kitchen, shower]);
    await openTimedRun([morning, kitchen], [makeBed, dishes, counter, shower]);
    const nextNames = ['Next Dishes', 'Next Wipe counter', 'Next Shower', 'All steps'];

    for (const [index, title] of ['Make bed', 'Dishes', 'Wipe counter', 'Shower'].entries()) {
      expect(getCurrentStep().getByRole('heading', { name: title })).toBeOnTheScreen();
      expect(screen.getByRole('button', { name: nextNames[index] })).toBeOnTheScreen();
      await user.press(screen.getByRole('button', { name: 'Done' }));
    }

    expect(await screen.findByText('Morning routine complete')).toBeOnTheScreen();
  });

  it('says that a routine that does not exist could not be found, and goes back to the routines', async () => {
    await openTasks(createAppClientsFake(), '/routines/missing/run');

    expect(await screen.findByText('This routine could not be found.')).toBeOnTheScreen();

    await userEvent.setup().press(screen.getByRole('button', { name: 'Back to routines' }));

    expect(await screen.findByRole('tab', { name: 'Routines' })).toBeSelected();
  });

  it('starts the run after a failed load when Try again is pressed', async () => {
    const shower = toRunTask('Shower');
    const routineApi = new FailingRoutineLoadApiFake(
      [toRoutine('morning', 'Morning routine', [shower])],
      new TaskApiFake([shower])
    );
    await openTasks(createAppClientsFake({ routineApi }), '/routines/morning/run');
    await screen.findByText('The routine could not be loaded.');

    await userEvent.setup().press(screen.getByRole('button', { name: 'Try again' }));

    expect(await screen.findByLabelText('Current step')).toBeOnTheScreen();
    expect(getCurrentStep().getByText('Shower')).toBeOnTheScreen();
  });
});

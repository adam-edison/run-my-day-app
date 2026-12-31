import { screen, userEvent, within } from '@testing-library/react-native';

import { TaskApiFake } from '../../_fakes/task/task-api.fake';
import { TaskViewApiFake } from '../../_fakes/task-view/task-view-api.fake';
import { createAppClientsFake } from '../../_fixtures/app-clients.fake';
import { toOneStepTask } from '../../_fixtures/task/one-step-task';
import { openTasks } from '../../_fixtures/task/task-routes';
import { toSavedView } from '../../_fixtures/task-view/saved-view';
import { readLimitHeadings, readTaskTitles } from '../../_fixtures/task-view/task-titles';
import { chooseView } from '../../_fixtures/task-view/view-tools';

beforeEach(() => {
  jest.useFakeTimers();
});

afterEach(() => {
  jest.useRealTimers();
});

describe('the parts of a view with a limit', () => {
  it('shows Dust, which is due in 2999, under "Not due yet" after Mop and Wash', async () => {
    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });
    const taskApi = new TaskApiFake([
      {
        ...toOneStepTask('dust', 'Dust', 'ready'),
        due: { date: '2999-02-05', time: null, isOptional: false },
      },
      toOneStepTask('mop', 'Mop', 'ready'),
      toOneStepTask('wash', 'Wash', 'ready'),
    ]);
    const limit = { unit: 'tasks' as const, count: 1 };
    const taskViewApi = new TaskViewApiFake([toSavedView('chores', 'Chores', { limit })]);
    await openTasks(createAppClientsFake({ taskApi, taskViewApi }));

    await chooseView(user, 'Chores');

    expect(readTaskTitles()).toEqual(['Mop', 'Wash', 'Dust']);
    expect(readLimitHeadings()).toEqual(['Within the limit', 'After the limit', 'Not due yet']);
  });

  it('names the task Kitchen care below its step Run the cleaner, which is too long', async () => {
    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });
    const care = toOneStepTask('care', 'Kitchen care', 'ready');
    const steps = care.steps.map(step => ({ ...step, title: 'Run the cleaner' }));
    const taskApi = new TaskApiFake([{ ...care, steps }]);
    const limit = { unit: 'minutes' as const, count: 1 };
    const taskViewApi = new TaskViewApiFake([toSavedView('chores', 'Chores', { limit })]);
    await openTasks(createAppClientsFake({ taskApi, taskViewApi }));

    await chooseView(user, 'Chores');

    const name = 'Run the cleaner, Kitchen care, 5 min, longer than the limit';
    const row = within(screen.getByRole('link', { name }));
    expect(row.getByText('Run the cleaner')).toBeOnTheScreen();
    expect(row.getByText('Kitchen care')).toBeOnTheScreen();
  });
});

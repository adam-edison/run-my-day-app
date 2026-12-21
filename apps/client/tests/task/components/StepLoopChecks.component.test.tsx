import { userEvent } from '@testing-library/react-native';
import { screen } from 'expo-router/testing-library';

import { TaskApiFake } from '../../_fakes/task/task-api.fake';
import { createAppClientsFake } from '../../_fixtures/app-clients.fake';
import { toTabataTask } from '../../_fixtures/task/tabata-task';
import { openTasks } from '../../_fixtures/task/task-routes';

beforeEach(() => {
  jest.useFakeTimers();
});

afterEach(() => {
  jest.useRealTimers();
});

describe('checking off the loops of a step in the task editor', () => {
  it('shows 1 of 2 after the first check of Work, and Work done after the second', async () => {
    const task = toTabataTask(false);
    const steps = task.steps.map(step =>
      step.title === 'Work' ? { ...step, loopCount: 2 } : step
    );
    const taskApi = new TaskApiFake([{ ...task, steps }]);
    await openTasks(createAppClientsFake({ taskApi }), '/tasks/a');
    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });

    await user.press(await screen.findByRole('checkbox', { name: 'Mark Work done' }));

    expect(screen.getByText('Suggested answer for Work: 30 s.')).toBeOnTheScreen();

    await user.press(screen.getByRole('button', { name: 'Mark done' }));

    expect(await screen.findByText('1 of 2')).toBeOnTheScreen();

    await user.press(screen.getByRole('checkbox', { name: 'Mark Work done' }));
    await user.press(screen.getByRole('button', { name: 'Mark done' }));

    expect(await screen.findByRole('checkbox', { name: 'Work done' })).toBeOnTheScreen();
    expect(screen.queryByText('1 of 2')).not.toBeOnTheScreen();
    expect(taskApi.tasks[0]?.steps[0]).toMatchObject({ status: 'done', timeSpentSeconds: 60 });
  });
});

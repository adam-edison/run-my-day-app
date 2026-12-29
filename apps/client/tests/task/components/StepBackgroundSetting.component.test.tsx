import { act, userEvent } from '@testing-library/react-native';
import { screen } from 'expo-router/testing-library';

import { FailingTaskSaveApiFake } from '../../_fakes/task/failing-task-save-api.fake';
import { TaskApiFake } from '../../_fakes/task/task-api.fake';
import { createAppClientsFake } from '../../_fixtures/app-clients.fake';
import { toGymTask } from '../../_fixtures/task/gym-task';
import { closeStep, openStep } from '../../_fixtures/task/step-list';
import { openTasks } from '../../_fixtures/task/task-routes';

beforeEach(() => {
  jest.useFakeTimers();
});

afterEach(() => {
  jest.useRealTimers();
});

describe('the setting "Runs in the background" of a step', () => {
  it('turns off with Undo and on again with Redo, saving each time', async () => {
    const taskApi = new TaskApiFake([toGymTask('ready')]);
    await openTasks(createAppClientsFake({ taskApi }), '/tasks/a');
    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });
    await openStep(user, 'Pack gym bag');
    await user.press(await screen.findByRole('switch', { name: 'Runs in the background' }));
    await closeStep(user);
    await act(() => jest.advanceTimersByTimeAsync(1000));

    await user.press(screen.getByRole('button', { name: 'Undo' }));
    await act(() => jest.advanceTimersByTimeAsync(1000));
    const afterUndo = taskApi.tasks[0]?.steps[0]?.runsInBackground ?? false;
    await user.press(screen.getByRole('button', { name: 'Redo' }));
    await act(() => jest.advanceTimersByTimeAsync(1000));

    expect(afterUndo).toBe(false);
    expect(taskApi.tasks[0]?.steps[0]?.runsInBackground).toBe(true);
  });

  it('cannot be changed on a done step', async () => {
    const taskApi = new TaskApiFake([toGymTask('done')]);
    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });
    await openTasks(
      createAppClientsFake({ taskApi }),
      '/tasks/a/steps/7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f'
    );
    const background = await screen.findByRole('switch', { name: 'Runs in the background' });

    await user.press(background);

    expect(background).toBeDisabled();
    expect(background).not.toBeChecked();
  });

  it('says that it is not saved when the server refuses it, and stays on', async () => {
    const taskApi = new FailingTaskSaveApiFake(toGymTask('ready'), 'taskLocked');
    await openTasks(createAppClientsFake({ taskApi }), '/tasks/a');
    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });
    await openStep(user, 'Pack gym bag');

    await user.press(await screen.findByRole('switch', { name: 'Runs in the background' }));
    await act(() => jest.advanceTimersByTimeAsync(1000));

    expect(await screen.findByText(/Your changes are not saved\.$/)).toBeOnTheScreen();
    expect(screen.getByRole('switch', { name: 'Runs in the background' })).toBeChecked();
  });
});

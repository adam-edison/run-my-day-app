import { userEvent } from '@testing-library/react-native';
import { screen } from 'expo-router/testing-library';

import { TaskApiFake } from '../../_fakes/task/task-api.fake';
import { createAppClientsFake } from '../../_fixtures/app-clients.fake';
import { chooseInEditorMenu } from '../../_fixtures/form/editor-menu';
import { withPhoneScreen } from '../../_fixtures/phone-screen';
import { fillNewStep, openStep } from '../../_fixtures/task/step-list';
import { toTabataTask } from '../../_fixtures/task/tabata-task';
import { openTasks } from '../../_fixtures/task/task-routes';

beforeEach(() => {
  jest.useFakeTimers();
});

afterEach(() => {
  jest.useRealTimers();
});

describe('adding with the + button on the page of a task', () => {
  it('starts with a step of 5 min and 1 loop, and offers a step group and a task', async () => {
    const taskApi = new TaskApiFake([toTabataTask(false)]);
    await openTasks(createAppClientsFake({ taskApi }), '/tasks/a');
    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });
    await screen.findByText('Work');

    await user.press(screen.getByRole('button', { name: 'Add' }));

    expect(screen.getByRole('tab', { name: 'Step' })).toBeSelected();
    expect(screen.getByRole('tab', { name: 'Step group' })).not.toBeSelected();
    expect(screen.getByRole('tab', { name: 'Task' })).not.toBeSelected();
    expect(screen.getByRole('button', { name: 'Length, 5 min' })).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: 'Loops, 1 loop' })).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: 'Add step' })).toBeDisabled();
  });

  it('keeps the typed name for a task, and adds the task instead of a step', async () => {
    const taskApi = new TaskApiFake([toTabataTask(false)]);
    await openTasks(createAppClientsFake({ taskApi }), '/tasks/a');
    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });
    await screen.findByText('Work');

    await user.press(screen.getByRole('button', { name: 'Add' }));
    await user.type(screen.getByLabelText('Step name'), 'Buy a mat');
    await user.press(screen.getByRole('tab', { name: 'Task' }));

    expect(screen.getByLabelText('Task title')).toHaveDisplayValue('Buy a mat');

    await user.press(screen.getByRole('button', { name: 'Add task' }));

    expect(taskApi.tasks.map(task => task.title)).toContain('Buy a mat');
    expect(taskApi.savedRequests).toEqual([]);
  });

  it('opens the page of a new step from "Add and open"', async () => {
    const taskApi = new TaskApiFake([toTabataTask(false)]);
    await openTasks(createAppClientsFake({ taskApi }), '/tasks/a');
    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });
    await screen.findByText('Work');

    await user.press(screen.getByRole('button', { name: 'Add' }));
    await user.type(screen.getByLabelText('Step name'), 'Stretch');
    await user.press(screen.getByRole('button', { name: 'Add and open' }));

    expect(await screen.findByRole('button', { name: 'Back to the task' })).toBeOnTheScreen();
    expect(screen.getByLabelText('Step name')).toHaveDisplayValue('Stretch');
  });

  it('inserts the group Warm up before Set break, and offers a step and a group inside a group', async () => {
    const taskApi = new TaskApiFake([toTabataTask(true)]);
    await openTasks(createAppClientsFake({ taskApi }), '/tasks/a');
    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });
    await user.press(await screen.findByRole('button', { name: 'Expand Round' }));

    await chooseInEditorMenu(user, 'Insert between steps');
    await user.press(screen.getByRole('button', { name: 'Insert before Set break' }));

    expect(screen.queryByRole('tab', { name: 'Task' })).toBeNull();

    await user.press(screen.getByRole('tab', { name: 'Step group' }));
    await fillNewStep(user, 'Step group', 'Warm up');

    expect(taskApi.tasks[0]?.groups).toMatchObject([
      expect.objectContaining({ name: 'Round', position: 0 }),
      expect.objectContaining({ name: 'Warm up', position: 2 }),
    ]);

    await chooseInEditorMenu(user, 'Insert between steps');
    await user.press(screen.getByRole('button', { name: 'Insert in the group Round before Rest' }));

    expect(screen.getByRole('tab', { name: 'Step' })).toBeOnTheScreen();
    expect(screen.getByRole('tab', { name: 'Step group' })).toBeOnTheScreen();
    expect(screen.queryByRole('tab', { name: 'Task' })).toBeNull();

    await fillNewStep(user, 'Step', 'Shake');

    expect(taskApi.tasks[0]?.steps.map(step => step.title)).toEqual([
      'Work',
      'Shake',
      'Rest',
      'Set break',
    ]);
  });

  it('offers a task and a routine, and no step, on the page of a step', async () => {
    const taskApi = new TaskApiFake([toTabataTask(false)]);

    await withPhoneScreen(async () => {
      await openTasks(createAppClientsFake({ taskApi }), '/tasks/a');
      const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });

      expect(await screen.findByRole('button', { name: 'Add' })).toBeOnTheScreen();

      await openStep(user, 'Set break');

      await user.press(await screen.findByRole('button', { name: 'Add' }));

      expect(screen.getByRole('tab', { name: 'Task' })).toBeSelected();
      expect(screen.getByRole('tab', { name: 'Routine' })).toBeOnTheScreen();
      expect(screen.queryByRole('tab', { name: 'Step' })).toBeNull();
    });
  });
});

import { act, userEvent, within } from '@testing-library/react-native';
import { screen } from 'expo-router/testing-library';

import { RoutinesTooLongTaskSaveApiFake } from '../../_fakes/task/routines-too-long-task-save-api.fake';
import { TaskApiFake } from '../../_fakes/task/task-api.fake';
import { createAppClientsFake } from '../../_fixtures/app-clients.fake';
import { chooseInEditorMenu } from '../../_fixtures/form/editor-menu';
import { withPhoneScreen } from '../../_fixtures/phone-screen';
import { fillNewStep, openStep, readRowTitles } from '../../_fixtures/task/step-list';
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

  it('adds three steps in a row with Enter below the chosen place, each new one with 5 min and 1 loop', async () => {
    const taskApi = new TaskApiFake([toTabataTask(false)]);
    await openTasks(createAppClientsFake({ taskApi }), '/tasks/a');
    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });
    await screen.findByText('Work');

    await chooseInEditorMenu(user, 'Insert between steps');
    await user.press(screen.getByRole('button', { name: 'Insert before Rest' }));
    const name = await screen.findByLabelText('Step name');
    await user.press(screen.getByRole('button', { name: 'Length, 5 min' }));
    await user.press(screen.getByRole('button', { name: '2' }));
    await user.press(screen.getByRole('button', { name: '0' }));
    await user.press(screen.getByRole('button', { name: 'OK' }));
    await user.press(screen.getByRole('button', { name: 'Loops, 1 loop' }));
    await user.press(screen.getByRole('button', { name: '3' }));
    await user.press(screen.getByRole('button', { name: 'OK' }));
    expect(screen.getByRole('button', { name: 'Length, 20 s' })).toBeOnTheScreen();
    await user.type(name, 'Shake', { submitEditing: true });

    expect(screen.getByText('Added "Shake".')).toBeOnTheScreen();
    expect(name).toHaveDisplayValue('');
    expect(screen.getByRole('button', { name: 'Length, 5 min' })).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: 'Loops, 1 loop' })).toBeOnTheScreen();

    await user.type(name, 'Stretch', { submitEditing: true });
    await user.type(name, 'Drink', { submitEditing: true });

    expect(readRowTitles()).toEqual(['Work', 'Shake', 'Stretch', 'Drink', 'Rest', 'Set break']);
  });

  it('keeps the name of a step that makes the task longer than 24 hours, and says why', async () => {
    const tabata = toTabataTask(false);
    const steps = tabata.steps.map(step => ({ ...step, estimateSeconds: 28_790 }));
    const taskApi = new TaskApiFake([{ ...tabata, steps }]);
    await openTasks(createAppClientsFake({ taskApi }), '/tasks/a');
    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });
    await screen.findByText('Work');
    await user.press(screen.getByRole('button', { name: 'Add' }));
    const name = await screen.findByLabelText('Step name');

    await user.type(name, 'Stretch', { submitEditing: true });

    expect(within(screen.getByLabelText('Add a step')).getByRole('alert')).toHaveTextContent(
      'A task can be at most 24 hours.'
    );
    expect(name).toHaveDisplayValue('Stretch');
    expect(screen.queryByText(/^Added /)).toBeNull();

    await user.press(screen.getByRole('button', { name: 'Length, 5 min' }));
    await user.press(screen.getByRole('button', { name: '2' }));
    await user.press(screen.getByRole('button', { name: '0' }));
    await user.press(screen.getByRole('button', { name: 'OK' }));
    expect(screen.queryByRole('alert')).toBeNull();
    await user.type(name, '', { submitEditing: true });

    expect(screen.getByText('Added "Stretch".')).toBeOnTheScreen();
    expect(readRowTitles()).toEqual(['Work', 'Rest', 'Set break', 'Stretch']);
  });

  it('says in the window why the app could not save the task after a step was added', async () => {
    const taskApi = new RoutinesTooLongTaskSaveApiFake(toTabataTask(false), ['Evening routine']);
    await openTasks(createAppClientsFake({ taskApi }), '/tasks/a');
    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });
    await screen.findByText('Work');
    await user.press(screen.getByRole('button', { name: 'Add' }));

    await user.type(await screen.findByLabelText('Step name'), 'Stretch', { submitEditing: true });
    await act(() => jest.advanceTimersByTimeAsync(1000));

    expect(within(screen.getByLabelText('Add a step')).getByRole('alert')).toHaveTextContent(
      'Evening routine would be longer than 24 hours. Shorten the task to save again.'
    );
    expect(screen.queryByText(/^Added /)).toBeNull();
  });

  it('adds two steps in a row with Enter at a place inside a step group', async () => {
    const taskApi = new TaskApiFake([toTabataTask(true)]);
    await openTasks(createAppClientsFake({ taskApi }), '/tasks/a');
    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });
    await user.press(await screen.findByRole('button', { name: 'Expand Round' }));

    await chooseInEditorMenu(user, 'Insert between steps');
    await user.press(screen.getByRole('button', { name: 'Insert in the group Round before Rest' }));
    const name = await screen.findByLabelText('Step name');
    await user.type(name, 'Shake', { submitEditing: true });
    await user.type(name, 'Drink', { submitEditing: true });

    expect(await screen.findByText('All changes saved')).toBeOnTheScreen();
    const task = taskApi.tasks[0];
    const round = task?.groups.find(group => group.name === 'Round');
    expect(task?.steps.map(step => [step.title, step.groupId === round?.id])).toEqual([
      ['Work', true],
      ['Shake', true],
      ['Drink', true],
      ['Rest', true],
      ['Set break', false],
    ]);
  });

  it('adds two step groups in a row with Enter at the end of the task', async () => {
    const taskApi = new TaskApiFake([toTabataTask(false)]);
    await openTasks(createAppClientsFake({ taskApi }), '/tasks/a');
    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });
    await screen.findByText('Work');
    await user.press(screen.getByRole('button', { name: 'Add' }));
    await user.press(screen.getByRole('tab', { name: 'Step group' }));
    const name = await screen.findByLabelText('Group name');

    await user.type(name, 'Warm up', { submitEditing: true });
    await user.type(name, 'Cool down', { submitEditing: true });

    expect(screen.getByText('Added "Cool down".')).toBeOnTheScreen();
    expect(await screen.findByText('All changes saved')).toBeOnTheScreen();
    expect(taskApi.tasks[0]?.groups.map(group => group.name)).toEqual(['Warm up', 'Cool down']);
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

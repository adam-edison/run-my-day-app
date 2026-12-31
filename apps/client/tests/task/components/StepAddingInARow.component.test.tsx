import { userEvent } from '@testing-library/react-native';
import { screen } from 'expo-router/testing-library';

import { TaskApiFake } from '../../_fakes/task/task-api.fake';
import { createAppClientsFake } from '../../_fixtures/app-clients.fake';
import { chooseInEditorMenu } from '../../_fixtures/form/editor-menu';
import { readRowTitles } from '../../_fixtures/task/step-list';
import { toTabataTask } from '../../_fixtures/task/tabata-task';
import { openTasks } from '../../_fixtures/task/task-routes';

beforeEach(() => {
  jest.useFakeTimers();
});

afterEach(() => {
  jest.useRealTimers();
});

describe('adding steps in a row on the page of a task', () => {
  it('adds two steps with the Add button, and closes with the X', async () => {
    const taskApi = new TaskApiFake([toTabataTask(false)]);
    await openTasks(createAppClientsFake({ taskApi }), '/tasks/a');
    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });
    await screen.findByText('Work');
    await user.press(screen.getByRole('button', { name: 'Add' }));
    const name = await screen.findByLabelText('Step name');

    await user.type(name, 'Shake');
    await user.press(screen.getByRole('button', { name: 'Add step' }));
    expect(screen.getByText('Added "Shake".')).toBeOnTheScreen();
    expect(name).toHaveDisplayValue('');
    await user.type(name, 'Drink');
    await user.press(screen.getByRole('button', { name: 'Add step' }));
    expect(screen.getByText('Added "Drink".')).toBeOnTheScreen();
    await user.press(screen.getByRole('button', { name: 'Close' }));

    expect(screen.queryByLabelText('Add a step')).toBeNull();
    expect(readRowTitles()).toEqual(['Work', 'Rest', 'Set break', 'Shake', 'Drink']);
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
});

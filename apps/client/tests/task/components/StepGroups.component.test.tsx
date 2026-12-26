import { userEvent } from '@testing-library/react-native';
import { screen } from 'expo-router/testing-library';

import { TaskApiFake } from '../../_fakes/task/task-api.fake';
import { createAppClientsFake } from '../../_fixtures/app-clients.fake';
import { chooseInEditorMenu } from '../../_fixtures/form/editor-menu';
import { toTabataTask } from '../../_fixtures/task/tabata-task';
import { addToSteps, closeStep, openStep } from '../../_fixtures/task/step-list';
import { openTasks } from '../../_fixtures/task/task-routes';

beforeEach(() => {
  jest.useFakeTimers();
});

afterEach(() => {
  jest.useRealTimers();
});

describe('step groups in the task editor', () => {
  it('shows the group Round with 8 loops, its estimate, and a summary of 3 steps and 8 min 30 s', async () => {
    await openTasks(
      createAppClientsFake({ taskApi: new TaskApiFake([toTabataTask(true)]) }),
      '/tasks/a'
    );

    expect(await screen.findByText('Round')).toBeOnTheScreen();
    expect(screen.getByLabelText('Loops: 8')).toBeOnTheScreen();
    expect(screen.getByText('8 min')).toBeOnTheScreen();
    expect(screen.getByText('3 steps, 8 min 30 s')).toBeOnTheScreen();
  });

  it('adds an empty group named Cool down at the end of the steps and saves it', async () => {
    const taskApi = new TaskApiFake([toTabataTask(false)]);
    await openTasks(createAppClientsFake({ taskApi }), '/tasks/a');
    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });
    await screen.findByText('Work');

    await addToSteps(user, 'Step group', 'Cool down');

    expect(screen.getByText('Cool down')).toBeOnTheScreen();
    expect(taskApi.savedRequests.at(-1)?.groups).toEqual([
      { id: expect.any(String), name: 'Cool down', loopCount: 1, position: 3 },
    ]);
  });

  it('groups the selected steps Work and Rest, then ungroups them again', async () => {
    const taskApi = new TaskApiFake([toTabataTask(false)]);
    await openTasks(createAppClientsFake({ taskApi }), '/tasks/a');
    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });
    await screen.findByText('Work');
    await chooseInEditorMenu(user, 'Select steps');
    await user.press(screen.getByRole('checkbox', { name: 'Select Work' }));
    await user.press(screen.getByRole('checkbox', { name: 'Select Rest' }));

    await user.press(screen.getByRole('button', { name: 'Group selected steps' }));

    expect(screen.getByText('Group 1')).toBeOnTheScreen();

    await user.press(screen.getByRole('checkbox', { name: 'Select group Group 1' }));

    expect(screen.getByText('1 group and 2 steps selected')).toBeOnTheScreen();

    await user.press(screen.getByRole('button', { name: 'Ungroup selected groups' }));

    expect(screen.queryByText('Group 1')).not.toBeOnTheScreen();
  });

  it('asks before deleting the group Round and deletes it with its 2 steps', async () => {
    const taskApi = new TaskApiFake([toTabataTask(true)]);
    await openTasks(createAppClientsFake({ taskApi }), '/tasks/a');
    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });
    await screen.findByText('Round');
    await chooseInEditorMenu(user, 'Select steps');
    await user.press(screen.getByRole('checkbox', { name: 'Select group Round' }));

    expect(screen.getByText('1 group selected')).toBeOnTheScreen();

    await user.press(screen.getByRole('button', { name: 'Delete selected steps' }));

    expect(screen.getByText('Delete the group "Round" and its 2 steps?')).toBeOnTheScreen();

    await user.press(screen.getByRole('button', { name: 'Delete' }));

    expect(screen.queryByText('Round')).not.toBeOnTheScreen();
    expect(screen.queryByText('Work')).not.toBeOnTheScreen();
    expect(screen.getByText('Set break')).toBeOnTheScreen();
  });

  it('sets 3 loops on the group Round from the Group loops dialog', async () => {
    await openTasks(
      createAppClientsFake({ taskApi: new TaskApiFake([toTabataTask(true)]) }),
      '/tasks/a'
    );
    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });
    await screen.findByText('Round');

    await openStep(user, 'Round');
    await user.press(await screen.findByRole('button', { name: 'Loops, 8' }));

    expect(screen.getByText('Group loops')).toBeOnTheScreen();

    await user.press(screen.getByRole('button', { name: '3' }));
    await user.press(screen.getByRole('button', { name: 'OK' }));

    expect(screen.getByRole('button', { name: 'Loops, 3' })).toBeOnTheScreen();
    await closeStep(user);

    expect(await screen.findByLabelText('Loops: 3')).toBeOnTheScreen();
    expect(screen.getByText('3 steps, 3 min 30 s')).toBeOnTheScreen();
  });

  it('ungroups Round from its page, and shows its 2 steps in the list', async () => {
    const taskApi = new TaskApiFake([toTabataTask(true)]);
    await openTasks(createAppClientsFake({ taskApi }), '/tasks/a');
    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });

    await openStep(user, 'Round');
    await user.press(await screen.findByRole('button', { name: 'Ungroup' }));

    expect(await screen.findByText('Work')).toBeOnTheScreen();
    expect(screen.getByText('Rest')).toBeOnTheScreen();
    expect(screen.queryByText('Round')).toBeNull();
    expect(taskApi.savedRequests.at(-1)?.groups).toEqual([]);
  });

  it('undoes the ungrouping of Round and redoes it, saving each time', async () => {
    const taskApi = new TaskApiFake([toTabataTask(true)]);
    await openTasks(createAppClientsFake({ taskApi }), '/tasks/a');
    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });
    await openStep(user, 'Round');
    await user.press(await screen.findByRole('button', { name: 'Ungroup' }));
    await screen.findByLabelText('Step 1');

    await user.press(screen.getByRole('button', { name: 'Undo' }));

    expect(screen.getByLabelText('Group name')).toHaveTextContent('Round');
    expect(taskApi.savedRequests.at(-1)?.groups).toMatchObject([{ name: 'Round', loopCount: 8 }]);

    await user.press(screen.getByRole('button', { name: 'Redo' }));

    expect(screen.queryByLabelText('Group name')).toBeNull();
    expect(taskApi.savedRequests.at(-1)?.groups).toEqual([]);
  });
});

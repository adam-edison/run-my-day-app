import { act, screen, userEvent, within } from '@testing-library/react-native';
import { router } from 'expo-router';

import { TaskApiFake } from '../../_fakes/task/task-api.fake';
import { createAppClientsFake } from '../../_fixtures/app-clients.fake';
import { chooseInEditorMenu } from '../../_fixtures/form/editor-menu';
import { moveRow } from '../../_fixtures/form/move-row';
import { toOneStepTask } from '../../_fixtures/task/one-step-task';
import { renameItem, selectRows, setLoops } from '../../_fixtures/task/step-list';
import { toStepOutline } from '../../_fixtures/task/step-outline';
import { toTabataTask } from '../../_fixtures/task/tabata-task';
import { openTasks } from '../../_fixtures/task/task-routes';

beforeEach(() => {
  jest.useFakeTimers();
});

afterEach(() => {
  jest.useRealTimers();
});

describe('copying, deleting, and undoing step groups', () => {
  it('pastes Round into another task, its step Rest as a plain step, and the plain step Workout inside Round', async () => {
    const workout = toOneStepTask('5a7c9e1f-3b5d-4f7a-9c1e-3f5a7c9e1b3d', 'Workout', 'ready');
    const taskApi = new TaskApiFake([toTabataTask(true), workout]);
    await openTasks(createAppClientsFake({ taskApi }), '/tasks/a');
    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });
    await screen.findByText('Round');
    await chooseInEditorMenu(user, 'Select steps');
    await selectRows(user, ['group Round']);
    await user.press(screen.getByRole('button', { name: 'Copy' }));
    await act(() => router.push(`/tasks/${workout.id}`));
    await screen.findByLabelText('Step 1');

    await chooseInEditorMenu(user, 'Select steps');
    await user.press(screen.getByRole('button', { name: 'Paste' }));
    await user.press(screen.getByRole('button', { name: 'Paste at the end' }));

    expect(toStepOutline(taskApi.tasks[1])).toEqual(['Workout', 'Round x 8: Work, Rest']);
    expect(taskApi.tasks[1]?.steps.map(step => step.estimateSeconds)).toEqual([300, 30, 30]);

    await user.press(screen.getByRole('button', { name: 'Done' }));
    await chooseInEditorMenu(user, 'Select steps');
    await selectRows(user, ['Rest']);
    await user.press(screen.getByRole('button', { name: 'Paste' }));

    expect(screen.getByRole('button', { name: 'Paste after Rest' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Paste at the end' })).toBeEnabled();

    await user.press(screen.getByRole('button', { name: 'Close' }));
    await user.press(screen.getByRole('button', { name: 'Copy' }));
    await user.press(screen.getByRole('button', { name: 'Paste' }));
    await user.press(screen.getByRole('button', { name: 'Paste at the end' }));

    expect(toStepOutline(taskApi.tasks[1])).toEqual(['Workout', 'Round x 8: Work, Rest', 'Rest']);

    await user.press(screen.getByRole('button', { name: 'Done' }));
    await chooseInEditorMenu(user, 'Select steps');
    await selectRows(user, ['Workout']);
    await user.press(screen.getByRole('button', { name: 'Copy' }));
    await selectRows(user, ['Workout', 'Work']);
    await user.press(screen.getByRole('button', { name: 'Paste' }));
    await user.press(screen.getByRole('button', { name: 'Paste after Work' }));

    expect(toStepOutline(taskApi.tasks[1])).toEqual([
      'Workout',
      'Round x 8: Work, Workout, Rest',
      'Rest',
    ]);
  });

  it('undoes and redoes a rename, a loop change, and a move of Round one at a time', async () => {
    const taskApi = new TaskApiFake([toTabataTask(true)]);
    await openTasks(createAppClientsFake({ taskApi }), '/tasks/a');
    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });
    await screen.findByText('Round');
    await renameItem(user, 'Round', 'Set');
    await act(() => jest.advanceTimersByTimeAsync(1000));
    await setLoops(user, 'Set', '4');
    await moveRow('Set', 'moveDown');

    expect(toStepOutline(taskApi.tasks[0])).toEqual(['Set break', 'Set x 4: Work, Rest']);

    const undone = [];
    for (let count = 0; count < 3; count += 1) {
      await user.press(screen.getByRole('button', { name: 'Undo' }));
      await act(() => jest.advanceTimersByTimeAsync(1000));
      undone.push(toStepOutline(taskApi.tasks[0]));
    }

    expect(undone).toEqual([
      ['Set x 4: Work, Rest', 'Set break'],
      ['Set x 8: Work, Rest', 'Set break'],
      ['Round x 8: Work, Rest', 'Set break'],
    ]);

    const redone = [];
    for (let count = 0; count < 3; count += 1) {
      await user.press(screen.getByRole('button', { name: 'Redo' }));
      await act(() => jest.advanceTimersByTimeAsync(1000));
      redone.push(toStepOutline(taskApi.tasks[0]));
    }

    expect(redone).toEqual([
      ['Set x 8: Work, Rest', 'Set break'],
      ['Set x 4: Work, Rest', 'Set break'],
      ['Set break', 'Set x 4: Work, Rest'],
    ]);
  });

  it('renames, loops, and deletes a group with the done step Work, brings Work back as Done with Undo, and keeps the last step', async () => {
    const tabata = toTabataTask(true);
    const groups = tabata.groups.map(group => ({ ...group, loopCount: 1 }));
    const taskApi = new TaskApiFake([{ ...tabata, groups }]);
    await taskApi.markStepDone({
      id: 'a',
      stepId: '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f',
      timeSpentSeconds: 60,
    });
    await openTasks(createAppClientsFake({ taskApi }), '/tasks/a');
    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });
    await screen.findByText('Round');

    await renameItem(user, 'Round', 'Set');
    await setLoops(user, 'Set', '4');
    await act(() => jest.advanceTimersByTimeAsync(1000));

    expect(toStepOutline(taskApi.tasks[0])).toEqual(['Set x 4: Work, Rest', 'Set break']);
    expect(taskApi.tasks[0]?.steps[0]).toMatchObject({ status: 'done', timeSpentSeconds: 60 });

    await chooseInEditorMenu(user, 'Select steps');
    await selectRows(user, ['group Set']);
    await user.press(screen.getByRole('button', { name: 'Delete selected steps' }));

    expect(screen.getByText('Delete the group "Set" and its 2 steps?')).toBeOnTheScreen();

    await user.press(screen.getByRole('button', { name: 'Delete' }));

    expect(toStepOutline(taskApi.tasks[0])).toEqual(['Set break']);

    await selectRows(user, ['Set break']);
    await user.press(screen.getByRole('button', { name: 'Delete selected steps' }));

    expect(screen.getByText('A task needs at least one step.')).toBeOnTheScreen();

    const tools = within(screen.getByLabelText('Selected steps'));
    await user.press(tools.getByRole('button', { name: 'Undo' }));
    await act(() => jest.advanceTimersByTimeAsync(1000));

    expect(toStepOutline(taskApi.tasks[0])).toEqual(['Set x 4: Work, Rest', 'Set break']);
    expect(taskApi.tasks[0]?.steps[0]).toMatchObject({ status: 'done', timeSpentSeconds: 60 });
  });
});

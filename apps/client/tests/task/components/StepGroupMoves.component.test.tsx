import { screen, userEvent } from '@testing-library/react-native';

import { TaskApiFake } from '../../_fakes/task/task-api.fake';
import { createAppClientsFake } from '../../_fixtures/app-clients.fake';
import { chooseInEditorMenu } from '../../_fixtures/form/editor-menu';
import { moveRow } from '../../_fixtures/form/move-row';
import { readRowTitles, selectRows } from '../../_fixtures/task/step-list';
import { toStepOutline } from '../../_fixtures/task/step-outline';
import { toTabataTask } from '../../_fixtures/task/tabata-task';
import { openTasks } from '../../_fixtures/task/task-routes';

beforeEach(() => {
  jest.useFakeTimers();
});

afterEach(() => {
  jest.useRealTimers();
});

describe('moving step groups and their steps', () => {
  it('moves and ungroups Round with the done step Work, then moves and deletes Work', async () => {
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

    await moveRow('Round', 'moveDown');

    expect(toStepOutline(taskApi.tasks[0])).toEqual(['Set break', 'Round x 1: Work, Rest']);

    await chooseInEditorMenu(user, 'Select steps');
    await selectRows(user, ['group Round']);
    await user.press(screen.getByRole('button', { name: 'Ungroup selected groups' }));

    expect(toStepOutline(taskApi.tasks[0])).toEqual(['Set break', 'Work', 'Rest']);
    expect(taskApi.tasks[0]?.steps[1]).toMatchObject({ status: 'done', timeSpentSeconds: 60 });

    await user.press(screen.getByRole('button', { name: 'Done' }));
    await moveRow('Work', 'moveUp');

    expect(toStepOutline(taskApi.tasks[0])).toEqual(['Work', 'Set break', 'Rest']);

    await chooseInEditorMenu(user, 'Select steps');
    await selectRows(user, ['Work']);
    await user.press(screen.getByRole('button', { name: 'Delete selected steps' }));

    expect(toStepOutline(taskApi.tasks[0])).toEqual(['Set break', 'Rest']);
  });

  it('moves Round past the group Warm-up, and pastes a copy of the empty group Later', async () => {
    const tabata = toTabataTask(true);
    const warmUp = { id: '1b2c3d4e-5f6a-4b7c-8d9e-0f1a2b3c4d5e', name: 'Warm-up', loopCount: 2 };
    const later = { id: '2c3d4e5f-6a7b-4c8d-9e0f-1a2b3c4d5e6f', name: 'Later', loopCount: 5 };
    const [work, rest, jog] = tabata.steps;
    const task = {
      ...tabata,
      groups: [
        { ...warmUp, position: 0 },
        ...tabata.groups.map(group => ({ ...group, position: 1 })),
        { ...later, position: 3 },
      ],
      steps: [{ ...jog!, title: 'Jog', groupId: warmUp.id }, work!, rest!],
    };
    const taskApi = new TaskApiFake([task]);
    await openTasks(createAppClientsFake({ taskApi }), '/tasks/a');
    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });
    await screen.findByText('Round');

    await moveRow('Round', 'moveUp');

    expect(toStepOutline(taskApi.tasks[0])).toEqual([
      'Round x 8: Work, Rest',
      'Warm-up x 2: Jog',
      'Later x 5: ',
    ]);

    await chooseInEditorMenu(user, 'Select steps');
    await selectRows(user, ['group Later']);
    await user.press(screen.getByRole('button', { name: 'Copy' }));
    await user.press(screen.getByRole('button', { name: 'Paste' }));
    await user.press(screen.getByRole('button', { name: 'Paste at the end' }));

    expect(toStepOutline(taskApi.tasks[0])).toEqual([
      'Round x 8: Work, Rest',
      'Warm-up x 2: Jog',
      'Later x 5: ',
      'Later x 5: ',
    ]);
  });

  it('keeps the emptied group Round in its place when the task opens again, fills it, and deletes it empty without a question', async () => {
    const tabata = toTabataTask(true);
    const [work, , setBreak] = tabata.steps;
    const taskApi = new TaskApiFake([{ ...tabata, steps: [work!, setBreak!] }]);
    await openTasks(createAppClientsFake({ taskApi }), '/tasks/a');
    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });
    await user.press(await screen.findByRole('button', { name: 'Expand Round' }));

    await moveRow('Work', 'moveDown');
    await moveRow('Work', 'moveDown');

    expect(toStepOutline(taskApi.tasks[0])).toEqual(['Round x 8: ', 'Set break', 'Work']);
    expect(screen.getByText('0 s')).toBeOnTheScreen();

    await screen.unmount();
    await openTasks(createAppClientsFake({ taskApi }), '/tasks/a');
    await user.press(await screen.findByRole('button', { name: 'Expand Round' }));

    expect(readRowTitles()).toEqual(['Round', 'Set break', 'Work']);

    await moveRow('Set break', 'moveUp');

    expect(toStepOutline(taskApi.tasks[0])).toEqual(['Round x 8: Set break', 'Work']);

    await chooseInEditorMenu(user, 'Select steps');
    await selectRows(user, ['Set break']);
    await user.press(screen.getByRole('button', { name: 'Delete selected steps' }));

    expect(toStepOutline(taskApi.tasks[0])).toEqual(['Round x 8: ', 'Work']);

    await selectRows(user, ['group Round']);
    await user.press(screen.getByRole('button', { name: 'Delete selected steps' }));

    expect(toStepOutline(taskApi.tasks[0])).toEqual(['Work']);
    expect(screen.queryByText(/^Delete the group/)).toBeNull();
  });
});

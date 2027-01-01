import { act, screen } from '@testing-library/react-native';

import { TaskApiFake } from '../../_fakes/task/task-api.fake';
import { dropRow, holdRow, letRowGo } from '../../_fixtures/task/drop-row';
import { openGroupedTask as openTask } from '../../_fixtures/task/grouped-task';
import { chooseInEditorMenu } from '../../_fixtures/form/editor-menu';
import { moveRow } from '../../_fixtures/form/move-row';
import { toPushUpTask } from '../../_fixtures/task/push-up-task';
import { fillNewStep, readRowTitles, selectRows } from '../../_fixtures/task/step-list';
import { toStepOutline } from '../../_fixtures/task/step-outline';
import { toTabataTask } from '../../_fixtures/task/tabata-task';

beforeEach(() => {
  jest.useFakeTimers();
});

afterEach(() => {
  jest.useRealTimers();
});

describe('a step group inside a step group', () => {
  it('shows the push-up workout with "Rep" inside "Set" and an estimate of 5 min', async () => {
    const user = await openTask(new TaskApiFake([toPushUpTask(true)]));

    expect(screen.getByText('3 steps, 5 min')).toBeOnTheScreen();
    expect(readRowTitles()).toEqual(['Set']);

    await user.press(screen.getByRole('button', { name: 'Expand Set' }));
    await user.press(screen.getByRole('button', { name: 'Expand Rep' }));

    expect(readRowTitles()).toEqual(['Set', 'Rep', 'Down', 'Up', 'Rest']);
    expect(screen.getByText('40 s')).toBeOnTheScreen();
  });

  it('groups "Round" with "Set break", then ungroups the outer group again', async () => {
    const taskApi = new TaskApiFake([toTabataTask(true)]);
    const user = await openTask(taskApi);
    await chooseInEditorMenu(user, 'Select steps');
    await selectRows(user, ['group Round', 'Set break']);

    expect(screen.getByText('1 group and 1 step selected')).toBeOnTheScreen();

    await user.press(screen.getByRole('button', { name: 'Group selected steps' }));

    expect(toStepOutline(taskApi.tasks[0])).toEqual([
      'Group 1 x 1: (Round x 8: Work, Rest), Set break',
    ]);
    expect(screen.getByText('0 selected')).toBeOnTheScreen();

    await selectRows(user, ['group Group 1']);

    expect(screen.getByText('1 group selected')).toBeOnTheScreen();

    await user.press(screen.getByRole('button', { name: 'Ungroup selected groups' }));

    expect(toStepOutline(taskApi.tasks[0])).toEqual(['Round x 8: Work, Rest', 'Set break']);
  });

  it('groups two groups that are next to each other, and not a group that holds a group', async () => {
    const taskApi = new TaskApiFake([toPushUpTask(false)]);
    const user = await openTask(taskApi);
    await chooseInEditorMenu(user, 'Select steps');
    await selectRows(user, ['group Rep', 'group Set']);

    expect(screen.getByText('2 groups selected')).toBeOnTheScreen();

    await user.press(screen.getByRole('button', { name: 'Group selected steps' }));

    expect(toStepOutline(taskApi.tasks[0])).toEqual([
      'Group 1 x 1: (Rep x 10: Down, Up), (Set x 3: Rest)',
    ]);

    await selectRows(user, ['group Group 1']);

    expect(screen.queryByRole('button', { name: 'Group selected steps' })).toBeNull();
  });

  it('moves "Rep" into the open group "Set", and out of it again', async () => {
    const taskApi = new TaskApiFake([toPushUpTask(false)]);
    const user = await openTask(taskApi);
    await user.press(screen.getByRole('button', { name: 'Expand Set' }));

    await moveRow('Rep', 'moveDown');

    expect(toStepOutline(taskApi.tasks[0])).toEqual(['Set x 3: (Rep x 10: Down, Up), Rest']);

    await moveRow('Rep', 'moveUp');

    expect(toStepOutline(taskApi.tasks[0])).toEqual(['Rep x 10: Down, Up', 'Set x 3: Rest']);
  });

  it('pastes a copy of "Rep" inside "Set", and turns off the places inside "Rep"', async () => {
    const taskApi = new TaskApiFake([toPushUpTask(true)]);
    const user = await openTask(taskApi);
    await user.press(screen.getByRole('button', { name: 'Expand Set' }));
    await user.press(screen.getByRole('button', { name: 'Expand Rep' }));
    await chooseInEditorMenu(user, 'Select steps');
    await selectRows(user, ['group Rep']);
    await user.press(screen.getByRole('button', { name: 'Copy' }));
    await selectRows(user, ['group Rep', 'Down']);
    await user.press(screen.getByRole('button', { name: 'Paste' }));

    expect(screen.getByRole('button', { name: 'Paste after Down' })).toBeDisabled();

    await user.press(screen.getByRole('button', { name: 'Close' }));
    await selectRows(user, ['Down', 'Rest']);
    await user.press(screen.getByRole('button', { name: 'Paste' }));
    await user.press(screen.getByRole('button', { name: 'Paste after Rest' }));

    expect(toStepOutline(taskApi.tasks[0])).toEqual([
      'Set x 3: (Rep x 10: Down, Up), Rest, (Rep x 10: Down, Up)',
    ]);
  });

  it('drops the group "Rep" inside "Set", and says why "Set" cannot go into a group', async () => {
    const task = toPushUpTask(false);
    const core = { id: '4d5e6f7a-8b9c-4d0e-8f1a-2b3c4d5e6f7a', name: 'Core', loopCount: 2 };
    const groups = [...task.groups, { ...core, position: 3 }];
    const taskApi = new TaskApiFake([{ ...task, groups }]);
    const user = await openTask(taskApi);
    const [set, rep] = task.groups.map(group => group.id);
    await user.press(screen.getByRole('button', { name: 'Expand Set' }));
    await user.press(screen.getByRole('button', { name: 'Expand Core' }));

    await dropRow(rep!, { top: 0, distance: 42 });

    const nested = ['Set x 3: (Rep x 10: Down, Up), Rest', 'Core x 2: '];
    expect(toStepOutline(taskApi.tasks[0])).toEqual(nested);

    await holdRow(set!, { top: 0, distance: 42 });

    expect(screen.getByLabelText('Not allowed here')).toBeOnTheScreen();
    expect(screen.queryByTestId(/^landing-line/)).toBeNull();

    await letRowGo(set!);

    expect(screen.queryByLabelText('Not allowed here')).toBeNull();
    expect(screen.getByText('A group inside a group cannot hold another group.')).toBeOnTheScreen();
    expect(readRowTitles()).toEqual(['Set', 'Rep', 'Rest', 'Core']);
    expect(toStepOutline(taskApi.tasks[0])).toEqual(nested);
  });

  it('shows where "Rest" lands, drops it right below the open group "Set", and undoes it', async () => {
    const task = toPushUpTask(true);
    const taskApi = new TaskApiFake([task]);
    const user = await openTask(taskApi);
    const rest = task.steps[2]!.id;
    await user.press(screen.getByRole('button', { name: 'Expand Set' }));
    await user.press(screen.getByRole('button', { name: 'Expand Rep' }));

    await holdRow(rest, { top: 169, distance: -46 });

    expect(screen.getByTestId('landing-line-level-2')).toBeOnTheScreen();

    await letRowGo(rest);

    const inRep = ['Set x 3: (Rep x 10: Down, Up, Rest)'];
    expect(toStepOutline(taskApi.tasks[0])).toEqual(inRep);
    expect(screen.queryByTestId(/^landing-line/)).toBeNull();

    await holdRow(rest, { top: 168, distance: 50 });

    expect(screen.getByTestId('landing-line-level-0')).toBeOnTheScreen();

    await letRowGo(rest);

    expect(toStepOutline(taskApi.tasks[0])).toEqual(['Set x 3: (Rep x 10: Down, Up)', 'Rest']);

    await user.press(screen.getByRole('button', { name: 'Undo' }));

    expect(toStepOutline(taskApi.tasks[0])).toEqual(inRep);
  });

  it('undoes and redoes grouping, moving out, and ungrouping one at a time', async () => {
    const taskApi = new TaskApiFake([toPushUpTask(true)]);
    const user = await openTask(taskApi);
    await user.press(screen.getByRole('button', { name: 'Expand Set' }));
    await moveRow('Rep', 'moveUp');
    await chooseInEditorMenu(user, 'Select steps');
    await selectRows(user, ['group Rep', 'group Set']);
    await user.press(screen.getByRole('button', { name: 'Group selected steps' }));
    await selectRows(user, ['group Group 1']);
    await user.press(screen.getByRole('button', { name: 'Ungroup selected groups' }));
    await user.press(screen.getByRole('button', { name: 'Done' }));

    const undone = [];
    for (let count = 0; count < 3; count += 1) {
      await user.press(screen.getByRole('button', { name: 'Undo' }));
      await act(() => jest.advanceTimersByTimeAsync(1000));
      undone.push(toStepOutline(taskApi.tasks[0]));
    }

    const apart = ['Rep x 10: Down, Up', 'Set x 3: Rest'];
    const grouped = ['Group 1 x 1: (Rep x 10: Down, Up), (Set x 3: Rest)'];
    expect(undone).toEqual([grouped, apart, ['Set x 3: (Rep x 10: Down, Up), Rest']]);

    const redone = [];
    for (let count = 0; count < 3; count += 1) {
      await user.press(screen.getByRole('button', { name: 'Redo' }));
      await act(() => jest.advanceTimersByTimeAsync(1000));
      redone.push(toStepOutline(taskApi.tasks[0]));
    }

    expect(redone).toEqual([apart, grouped, apart]);
  });

  it('shows both levels of a Done task with none of the editing controls', async () => {
    const task = toPushUpTask(true);
    const steps = task.steps.map(step => ({ ...step, status: 'done' as const }));
    const user = await openTask(new TaskApiFake([{ ...task, status: 'done', steps }]));

    await user.press(screen.getByRole('button', { name: 'Expand Set' }));
    await user.press(screen.getByRole('button', { name: 'Expand Rep' }));

    expect(readRowTitles()).toEqual(['Set', 'Rep', 'Down', 'Up', 'Rest']);
    expect(screen.queryByRole('button', { name: 'Settings of Rep' })).toBeNull();
    expect(screen.queryByRole('button', { name: 'Add' })).toBeNull();
    expect(screen.queryByLabelText('Move Rep')).toBeNull();
  });

  it('offers only a step at a place inside "Rep"', async () => {
    const taskApi = new TaskApiFake([toPushUpTask(true)]);
    const user = await openTask(taskApi);
    await user.press(screen.getByRole('button', { name: 'Expand Set' }));
    await user.press(screen.getByRole('button', { name: 'Expand Rep' }));
    await chooseInEditorMenu(user, 'Insert between steps');
    await user.press(screen.getByRole('button', { name: 'Insert at the end of the group Rep' }));
    await screen.findByPlaceholderText('Name a step');

    expect(screen.queryByRole('tab', { name: 'Step group' })).toBeNull();
  });

  it('adds the group "Stretch" inside "Set"', async () => {
    const taskApi = new TaskApiFake([toPushUpTask(true)]);
    const user = await openTask(taskApi);
    await user.press(screen.getByRole('button', { name: 'Expand Set' }));
    await chooseInEditorMenu(user, 'Insert between steps');
    await user.press(screen.getByRole('button', { name: 'Insert at the end of the group Set' }));
    await user.press(await screen.findByRole('tab', { name: 'Step group' }));
    await fillNewStep(user, 'Step group', 'Stretch');

    expect(toStepOutline(taskApi.tasks[0])).toEqual([
      'Set x 3: (Rep x 10: Down, Up), Rest, (Stretch x 1: )',
    ]);
  });

  it('deletes "Set" with "Rep" inside it after a question that counts all 3 steps', async () => {
    const task = toPushUpTask(true);
    const [step] = toTabataTask(false).steps;
    const plain = { ...step!, id: '3c4d5e6f-7a8b-4c9d-8e0f-1a2b3c4d5e6f', title: 'Stretch' };
    const taskApi = new TaskApiFake([{ ...task, steps: [...task.steps, plain] }]);
    const user = await openTask(taskApi);
    await chooseInEditorMenu(user, 'Select steps');
    await selectRows(user, ['group Set']);
    await user.press(screen.getByRole('button', { name: 'Delete selected steps' }));

    expect(screen.getByText('Delete the group "Set" and its 3 steps?')).toBeOnTheScreen();

    await user.press(screen.getByRole('button', { name: 'Delete' }));

    expect(toStepOutline(taskApi.tasks[0])).toEqual(['Stretch']);
  });
});

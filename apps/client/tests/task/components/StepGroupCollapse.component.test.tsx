import { userEvent } from '@testing-library/react-native';
import { screen } from 'expo-router/testing-library';

import { TaskApiFake } from '../../_fakes/task/task-api.fake';
import { createAppClientsFake } from '../../_fixtures/app-clients.fake';
import { chooseInEditorMenu } from '../../_fixtures/form/editor-menu';
import { toTabataTask } from '../../_fixtures/task/tabata-task';
import { moveRow } from '../../_fixtures/form/move-row';
import { fillNewStep } from '../../_fixtures/task/step-list';
import { openTasks } from '../../_fixtures/task/task-routes';

beforeEach(() => {
  jest.useFakeTimers();
});

afterEach(() => {
  jest.useRealTimers();
});

describe('collapsing step groups in the task editor', () => {
  it('opens the task with Round collapsed, then shows and hides Work and Rest', async () => {
    const taskApi = new TaskApiFake([toTabataTask(true)]);
    await openTasks(createAppClientsFake({ taskApi }), '/tasks/a');
    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });
    await screen.findByText('Round');

    expect(screen.queryByText('Work')).not.toBeOnTheScreen();

    await user.press(screen.getByRole('button', { name: 'Expand Round' }));

    expect(screen.getByText('Work')).toBeOnTheScreen();
    expect(screen.getByText('Rest')).toBeOnTheScreen();

    await user.press(screen.getByRole('button', { name: 'Collapse Round' }));

    expect(screen.queryByText('Work')).not.toBeOnTheScreen();
  });

  it('opens Round when the address names its step Rest', async () => {
    const taskApi = new TaskApiFake([toTabataTask(true)]);
    await openTasks(
      createAppClientsFake({ taskApi }),
      '/tasks/a?step=8a2d3e4f-5c6b-4d7e-9fa0-1b2c3d4e5f60'
    );

    expect(await screen.findByText('Rest')).toBeOnTheScreen();
  });

  it('moves Set break into the open group Round, and past it while Round is collapsed', async () => {
    const taskApi = new TaskApiFake([toTabataTask(true)]);
    await openTasks(createAppClientsFake({ taskApi }), '/tasks/a');
    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });
    await user.press(await screen.findByRole('button', { name: 'Expand Round' }));

    await moveRow('Set break', 'moveUp');
    await user.press(screen.getByRole('button', { name: 'Collapse Round' }));

    expect(screen.queryByText('Set break')).not.toBeOnTheScreen();

    await user.press(screen.getByRole('button', { name: 'Expand Round' }));
    await moveRow('Set break', 'moveDown');
    await user.press(screen.getByRole('button', { name: 'Collapse Round' }));
    await moveRow('Set break', 'moveUp');

    expect(screen.getByText('Set break')).toBeOnTheScreen();
  });

  it('shows gaps inside and outside the open group, and adds a step above Round from the outer gap', async () => {
    const taskApi = new TaskApiFake([toTabataTask(true)]);
    await openTasks(createAppClientsFake({ taskApi }), '/tasks/a');
    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });
    await user.press(await screen.findByRole('button', { name: 'Expand Round' }));

    await chooseInEditorMenu(user, 'Insert between steps');

    expect(
      screen
        .getAllByRole('button', { name: /^Insert (in|at|before)/ })
        .map(gap => String(gap.props.accessibilityLabel ?? gap.props['aria-label']))
    ).toEqual([
      'Insert before the group Round',
      'Insert in the group Round before Work',
      'Insert in the group Round before Rest',
      'Insert at the end of the group Round',
      'Insert before Set break',
      'Insert at the end',
    ]);

    await user.press(screen.getByRole('button', { name: 'Insert before the group Round' }));
    await fillNewStep(user, 'Step', 'Warm up');
    await user.press(screen.getByRole('button', { name: 'Collapse Round' }));

    expect(screen.getByLabelText('Step 1')).toHaveTextContent('Warm up');
  });

  it('turns off the paste places inside Round while the copied items include a group', async () => {
    const taskApi = new TaskApiFake([toTabataTask(true)]);
    await openTasks(createAppClientsFake({ taskApi }), '/tasks/a');
    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });
    await user.press(await screen.findByRole('button', { name: 'Expand Round' }));
    await chooseInEditorMenu(user, 'Select steps');
    await user.press(screen.getByRole('checkbox', { name: 'Select group Round' }));
    await user.press(screen.getByRole('button', { name: 'Copy' }));

    expect(screen.getByText('1 group selected, 1 group copied')).toBeOnTheScreen();

    await user.press(screen.getByRole('checkbox', { name: 'Select group Round' }));
    await user.press(screen.getByRole('checkbox', { name: 'Select Work' }));
    await user.press(screen.getByRole('button', { name: 'Paste' }));

    expect(screen.getByRole('button', { name: 'Paste after Work' })).toBeDisabled();

    await user.press(screen.getByRole('button', { name: 'Paste at the end' }));

    expect(screen.getAllByText('Round')).toHaveLength(2);
    expect(screen.getAllByText('Work')).toHaveLength(2);
  });
});

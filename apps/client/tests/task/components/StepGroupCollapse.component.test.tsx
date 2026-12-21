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

describe('collapsing step groups in the task editor', () => {
  it('opens the task with Round collapsed, then shows and hides Work and Rest', async () => {
    const taskApi = new TaskApiFake([toTabataTask(true)]);
    await openTasks(createAppClientsFake({ taskApi }), '/tasks/a');
    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });
    await screen.findByDisplayValue('Round');

    expect(screen.queryByDisplayValue('Work')).not.toBeOnTheScreen();

    await user.press(screen.getByRole('button', { name: 'Expand Round' }));

    expect(screen.getByDisplayValue('Work')).toBeOnTheScreen();
    expect(screen.getByDisplayValue('Rest')).toBeOnTheScreen();

    await user.press(screen.getByRole('button', { name: 'Collapse Round' }));

    expect(screen.queryByDisplayValue('Work')).not.toBeOnTheScreen();
  });

  it('opens Round when the address names its step Rest', async () => {
    const taskApi = new TaskApiFake([toTabataTask(true)]);
    await openTasks(
      createAppClientsFake({ taskApi }),
      '/tasks/a?step=8a2d3e4f-5c6b-4d7e-9fa0-1b2c3d4e5f60'
    );

    expect(await screen.findByDisplayValue('Rest')).toBeOnTheScreen();
  });

  it('moves Set break into the open group Round, and past it while Round is collapsed', async () => {
    const taskApi = new TaskApiFake([toTabataTask(true)]);
    await openTasks(createAppClientsFake({ taskApi }), '/tasks/a');
    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });
    await user.press(await screen.findByRole('button', { name: 'Expand Round' }));

    await user.press(screen.getByRole('button', { name: 'Move Set break up' }));
    await user.press(screen.getByRole('button', { name: 'Collapse Round' }));

    expect(screen.queryByDisplayValue('Set break')).not.toBeOnTheScreen();

    await user.press(screen.getByRole('button', { name: 'Expand Round' }));
    await user.press(screen.getByRole('button', { name: 'Move Set break down' }));
    await user.press(screen.getByRole('button', { name: 'Collapse Round' }));
    await user.press(screen.getByRole('button', { name: 'Move Set break up' }));

    expect(screen.getByDisplayValue('Set break')).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: 'Move Round up' })).toBeEnabled();
    expect(screen.getByRole('button', { name: 'Move Set break up' })).toBeDisabled();
  });

  it('shows gaps inside and outside the open group, and adds a step above Round from the outer gap', async () => {
    const taskApi = new TaskApiFake([toTabataTask(true)]);
    await openTasks(createAppClientsFake({ taskApi }), '/tasks/a');
    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });
    await user.press(await screen.findByRole('button', { name: 'Expand Round' }));

    await user.press(screen.getByRole('button', { name: 'Insert step' }));

    expect(
      screen
        .getAllByRole('button', { name: /^Insert a step (in|at|before)/ })
        .map(gap => String(gap.props.accessibilityLabel ?? gap.props['aria-label']))
    ).toEqual([
      'Insert a step before the group Round',
      'Insert a step in the group Round before Work',
      'Insert a step in the group Round before Rest',
      'Insert a step at the end of the group Round',
      'Insert a step before Set break',
      'Insert a step at the end',
    ]);

    await user.press(screen.getByRole('button', { name: 'Insert a step before the group Round' }));
    await user.press(screen.getByRole('button', { name: 'Collapse Round' }));

    expect(screen.getByDisplayValue('Step 1')).toBeOnTheScreen();
  });

  it('turns off the paste places inside Round while the copied items include a group', async () => {
    const taskApi = new TaskApiFake([toTabataTask(true)]);
    await openTasks(createAppClientsFake({ taskApi }), '/tasks/a');
    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });
    await user.press(await screen.findByRole('button', { name: 'Expand Round' }));
    await user.press(screen.getByRole('button', { name: 'Select steps' }));
    await user.press(screen.getByRole('checkbox', { name: 'Select group Round' }));
    await user.press(screen.getByRole('button', { name: 'Copy' }));

    expect(screen.getByText('1 group selected · 1 group copied')).toBeOnTheScreen();

    await user.press(screen.getByRole('checkbox', { name: 'Select group Round' }));
    await user.press(screen.getByRole('checkbox', { name: 'Select Work' }));
    await user.press(screen.getByRole('button', { name: 'Paste' }));

    expect(screen.getByRole('button', { name: 'Paste after Work' })).toBeDisabled();

    await user.press(screen.getByRole('button', { name: 'Paste at the end' }));

    expect(screen.getAllByDisplayValue('Round')).toHaveLength(2);
    expect(screen.getAllByDisplayValue('Work')).toHaveLength(2);
  });
});

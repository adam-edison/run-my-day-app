import { act, screen, userEvent } from '@testing-library/react-native';

import { TaskApiFake } from '../../_fakes/task/task-api.fake';
import { createAppClientsFake } from '../../_fixtures/app-clients.fake';
import { chooseInEditorMenu } from '../../_fixtures/form/editor-menu';
import {
  addToSteps,
  closeStep,
  fillNewStep,
  openStep,
  readRowTitles,
  selectRows,
} from '../../_fixtures/task/step-list';
import { toStepOutline } from '../../_fixtures/task/step-outline';
import { toTabataTask } from '../../_fixtures/task/tabata-task';
import { openTasks } from '../../_fixtures/task/task-routes';

beforeEach(() => {
  jest.useFakeTimers();
});

afterEach(() => {
  jest.useRealTimers();
});

describe('the rules of step groups in the task editor', () => {
  it('groups only steps that are next to each other in the same place', async () => {
    const taskApi = new TaskApiFake([toTabataTask(true)]);
    await openTasks(createAppClientsFake({ taskApi }), '/tasks/a');
    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });
    await user.press(await screen.findByRole('button', { name: 'Expand Round' }));
    await addToSteps(user, 'Step', 'Walk');
    await addToSteps(user, 'Step', 'Stretch');
    await chooseInEditorMenu(user, 'Select steps');

    await selectRows(user, ['Rest']);

    expect(screen.getByRole('button', { name: 'Group selected steps' })).toBeEnabled();

    await selectRows(user, ['Set break']);

    expect(screen.getByRole('button', { name: 'Group selected steps' })).toBeDisabled();

    await selectRows(user, ['Rest']);

    expect(screen.getByRole('button', { name: 'Group selected steps' })).toBeEnabled();

    await selectRows(user, ['Stretch']);

    expect(screen.getByRole('button', { name: 'Group selected steps' })).toBeDisabled();

    await selectRows(user, ['Walk']);

    expect(screen.getByRole('button', { name: 'Group selected steps' })).toBeEnabled();
  });

  it('refuses an empty group name, and saves two groups with the name Round', async () => {
    const taskApi = new TaskApiFake([toTabataTask(true)]);
    await openTasks(createAppClientsFake({ taskApi }), '/tasks/a');
    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });
    await screen.findByText('Round');
    await addToSteps(user, 'Step group', 'Later');

    expect(toStepOutline(taskApi.tasks[0])).toEqual([
      'Round x 8: Work, Rest',
      'Set break',
      'Later x 1: ',
    ]);

    await openStep(user, 'Later');
    const name = await screen.findByDisplayValue('Later');
    await user.clear(name);

    expect(screen.getByRole('alert')).toHaveTextContent('Enter a group name.');

    await user.type(name, 'Round');
    await closeStep(user);
    await act(() => jest.advanceTimersByTimeAsync(1000));

    expect(toStepOutline(taskApi.tasks[0])).toEqual([
      'Round x 8: Work, Rest',
      'Set break',
      'Round x 1: ',
    ]);
  });

  it('inserts a step just inside and just outside each edge of Round, and only outside while Round is collapsed', async () => {
    const taskApi = new TaskApiFake([toTabataTask(true)]);
    await openTasks(createAppClientsFake({ taskApi }), '/tasks/a');
    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });
    await screen.findByText('Round');
    await chooseInEditorMenu(user, 'Insert between steps');

    expect(screen.getAllByRole('button', { name: /^Insert (before|in|at) / })).toHaveLength(3);
    expect(screen.getAllByRole('button', { name: /^Insert .*group Round/ })).toHaveLength(1);

    await user.press(screen.getByRole('button', { name: 'Cancel' }));
    await user.press(screen.getByRole('button', { name: 'Expand Round' }));

    for (const [place, title] of [
      ['Insert in the group Round before Work', 'Jog'],
      ['Insert before the group Round', 'Stand up'],
      ['Insert before Set break', 'Breathe'],
      ['Insert at the end of the group Round', 'Shake'],
    ] as const) {
      await chooseInEditorMenu(user, 'Insert between steps');
      await user.press(screen.getByRole('button', { name: place }));
      await fillNewStep(user, 'Step', title);
    }

    expect(toStepOutline(taskApi.tasks[0])).toEqual([
      'Stand up',
      'Round x 8: Jog, Work, Rest, Shake',
      'Breathe',
      'Set break',
    ]);

    await user.press(screen.getByRole('button', { name: 'Undo' }));

    expect(readRowTitles()).toEqual([
      'Stand up',
      'Round',
      'Jog',
      'Work',
      'Rest',
      'Breathe',
      'Set break',
    ]);
  });

  it.each([
    { status: 'canceled' as const, label: 'Canceled' },
    { status: 'archived' as const, label: 'Archived' },
    { status: 'done' as const, label: 'Done' },
  ])(
    'opens Round on a task with the status $label, with none of its editing controls',
    async ({ status, label }) => {
      const tabata = toTabataTask(true);
      const steps = tabata.steps.map(step =>
        status === 'done' ? { ...step, status, timeSpentSeconds: 30 } : step
      );
      const taskApi = new TaskApiFake([{ ...tabata, steps, status }]);
      await openTasks(createAppClientsFake({ taskApi }), '/tasks/a');
      const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });

      expect(await screen.findByRole('button', { name: `Status, ${label}` })).toBeOnTheScreen();
      expect(screen.getByLabelText('Group name')).toHaveTextContent('Round');
      expect(screen.getByLabelText('Loops: 8')).toBeOnTheScreen();
      expect(screen.queryByRole('button', { name: 'Settings of Round' })).toBeNull();
      expect(screen.queryByRole('button', { name: 'Add' })).toBeNull();
      expect(screen.queryByLabelText('Move Round')).toBeNull();

      await user.press(screen.getByRole('button', { name: 'Expand Round' }));

      expect(screen.getByText('Work')).toBeOnTheScreen();
    }
  );
});

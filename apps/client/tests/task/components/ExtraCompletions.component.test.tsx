import { screen, userEvent, waitFor } from '@testing-library/react-native';

import { ClockClientFake } from '../../_fakes/clock/clock-client.fake';
import { TaskApiFake } from '../../_fakes/task/task-api.fake';
import { createAppClientsFake } from '../../_fixtures/app-clients.fake';
import { chooseInEditorMenu } from '../../_fixtures/form/editor-menu';
import { toGymTask } from '../../_fixtures/task/gym-task';
import { openTasks } from '../../_fixtures/task/task-routes';

const now = '2026-12-23T15:00:00.000Z';
const dueTomorrow = { date: '2026-12-24', time: null, isOptional: false };
const text = 'Do this task in every run. Extra completions do not move the due date.';

describe('extra completions of a task', () => {
  it('turns the setting on, shows it on the task page, and opens "Task settings" from there', async () => {
    const taskApi = new TaskApiFake([toGymTask('ready')]);
    const user = userEvent.setup();
    await openTasks(createAppClientsFake({ taskApi }), '/tasks/a');
    await screen.findByRole('button', { name: 'Status, Ready' });
    expect(screen.queryByRole('button', { name: 'Extra completions, On' })).toBeNull();

    await chooseInEditorMenu(user, 'Task settings');
    expect(await screen.findByText(text)).toBeOnTheScreen();
    await user.press(screen.getByRole('switch', { name: 'Extra completions' }));

    expect(screen.getByRole('switch', { name: 'Extra completions' })).toBeChecked();
    await waitFor(() => expect(taskApi.tasks[0]).toMatchObject({ extraCompletions: true }));

    await user.press(screen.getByRole('button', { name: 'Back to the task' }));
    await user.press(await screen.findByRole('button', { name: 'Extra completions, On' }));

    expect(await screen.findByRole('switch', { name: 'Extra completions' })).toBeChecked();
  });

  it('says that the task is still due after an early completion, takes the completion back with Undo, and repeats it with Redo', async () => {
    const task = { ...toGymTask('ready'), due: dueTomorrow, extraCompletions: true };
    const taskApi = new TaskApiFake([task], now);
    const clock = new ClockClientFake(new Date(now));
    const user = userEvent.setup();
    await openTasks(createAppClientsFake({ taskApi, clock }), '/tasks/a');

    await user.press(await screen.findByRole('button', { name: 'Status, Ready' }));
    await user.press(screen.getByRole('menuitem', { name: 'Done' }));
    await user.press(screen.getByRole('button', { name: 'Complete all steps' }));

    expect(await screen.findByText('Completed. Still due Tomorrow (Thu 24th).')).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: 'Status, Ready' })).toBeOnTheScreen();
    expect(screen.getByText('Tomorrow (Thu 24th)')).not.toHaveStyle({
      textDecorationLine: 'line-through',
    });
    expect(taskApi.tasks[0]).toMatchObject({ due: dueTomorrow, completionCount: 1 });

    await user.press(screen.getByRole('button', { name: 'Undo the completion' }));

    await waitFor(() =>
      expect(taskApi.tasks[0]).toMatchObject({ due: dueTomorrow, completionCount: 0 })
    );
    expect(screen.queryByText('Completed. Still due Tomorrow (Thu 24th).')).toBeNull();

    await user.press(screen.getByRole('button', { name: 'Redo' }));

    await waitFor(() =>
      expect(taskApi.tasks[0]).toMatchObject({
        status: 'ready',
        due: dueTomorrow,
        completionCount: 1,
      })
    );
  });

  it('shows the row of a Done task without letting it open "Task settings"', async () => {
    const task = { ...toGymTask('ready'), status: 'done' as const, extraCompletions: true };
    const taskApi = new TaskApiFake([task]);

    await openTasks(createAppClientsFake({ taskApi }), '/tasks/a');

    expect(await screen.findByText('Extra completions')).toBeOnTheScreen();
    expect(screen.queryByRole('button', { name: 'Extra completions, On' })).toBeNull();
  });

  it('keeps the due date when the task is completed twice on the same day', async () => {
    const task = { ...toGymTask('ready'), due: dueTomorrow, extraCompletions: true };
    const taskApi = new TaskApiFake([task], now);
    const clock = new ClockClientFake(new Date(now));
    const user = userEvent.setup();
    await openTasks(createAppClientsFake({ taskApi, clock }), '/tasks/a');

    await user.press(await screen.findByRole('button', { name: 'Status, Ready' }));
    await user.press(screen.getByRole('menuitem', { name: 'Done' }));
    await user.press(screen.getByRole('button', { name: 'Complete all steps' }));
    await screen.findByText('Completed. Still due Tomorrow (Thu 24th).');
    await user.press(screen.getByRole('button', { name: 'Status, Ready' }));
    await user.press(screen.getByRole('menuitem', { name: 'Done' }));
    await user.press(screen.getByRole('button', { name: 'Complete all steps' }));

    await waitFor(() => expect(taskApi.tasks[0]).toMatchObject({ completionCount: 2 }));
    expect(taskApi.tasks[0]).toMatchObject({ status: 'ready', due: dueTomorrow });
    expect(
      await screen.findByRole('button', { name: 'Due, Tomorrow (Thu 24th)' })
    ).toBeOnTheScreen();
  });

  it('says that a task without a due date is Ready again', async () => {
    const taskApi = new TaskApiFake([{ ...toGymTask('ready'), extraCompletions: true }], now);
    const clock = new ClockClientFake(new Date(now));
    const user = userEvent.setup();
    await openTasks(createAppClientsFake({ taskApi, clock }), '/tasks/a');

    await user.press(await screen.findByRole('button', { name: 'Status, Ready' }));
    await user.press(screen.getByRole('menuitem', { name: 'Done' }));
    await user.press(screen.getByRole('button', { name: 'Complete all steps' }));

    expect(await screen.findByText('Completed. It is Ready again.')).toBeOnTheScreen();
    expect(taskApi.tasks[0]).toMatchObject({ status: 'ready', due: null, completionCount: 1 });
  });

  it.each(['done', 'canceled', 'archived'] as const)(
    'locks the switch of a task with the status %s',
    async status => {
      const taskApi = new TaskApiFake([{ ...toGymTask('ready'), status }]);

      await openTasks(createAppClientsFake({ taskApi }), '/tasks/a/settings');

      expect(await screen.findByRole('switch', { name: 'Extra completions' })).toBeDisabled();
    }
  );
});

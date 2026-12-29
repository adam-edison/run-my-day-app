import { act, screen, userEvent, within } from '@testing-library/react-native';

import { ClockClientFake } from '../../_fakes/clock/clock-client.fake';
import { TaskApiFake } from '../../_fakes/task/task-api.fake';
import { createAppClientsFake } from '../../_fixtures/app-clients.fake';
import { chooseInEditorMenu } from '../../_fixtures/form/editor-menu';
import { moveRow } from '../../_fixtures/form/move-row';
import { withPhoneScreen } from '../../_fixtures/phone-screen';
import { toGymTask } from '../../_fixtures/task/gym-task';
import { checkOffStep } from '../../_fixtures/task/step-done';
import { addToSteps, closeStep, fillNewStep, openStep } from '../../_fixtures/task/step-list';
import { toTabataTask } from '../../_fixtures/task/tabata-task';
import { openTasks } from '../../_fixtures/task/task-routes';

beforeEach(() => {
  jest.useFakeTimers();
});

afterEach(() => {
  jest.useRealTimers();
});

describe('the task editor from its rows to its notes', () => {
  it('shows the loops and the wait mark of a step in its row after its page changes them, and moves the last step to the top', async () => {
    const taskApi = new TaskApiFake([toTabataTask(false)]);
    await openTasks(createAppClientsFake({ taskApi }), '/tasks/a');
    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });
    await openStep(user, 'Work');
    await user.press(await screen.findByRole('button', { name: 'Loops, 1' }));
    await user.press(screen.getByRole('button', { name: '3' }));
    await user.press(screen.getByRole('button', { name: 'OK' }));
    await user.press(screen.getByRole('switch', { name: 'Wait for done' }));
    await closeStep(user);

    expect(screen.getAllByLabelText('Loops: 3')).toHaveLength(1);
    expect(screen.getAllByLabelText('Waits for done')).toHaveLength(1);

    await moveRow('Set break', 'moveUp');
    await moveRow('Set break', 'moveUp');
    await act(() => jest.advanceTimersByTimeAsync(1000));

    expect(taskApi.tasks[0]?.steps).toMatchObject([
      { title: 'Set break', loopCount: 1, waitForDone: false },
      { title: 'Work', loopCount: 3, waitForDone: true },
      { title: 'Rest', loopCount: 1, waitForDone: false },
    ]);
  });

  it('groups two steps, and inserts a step above the collapsed group', async () => {
    const taskApi = new TaskApiFake([toTabataTask(false)]);
    await openTasks(createAppClientsFake({ taskApi }), '/tasks/a');
    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });
    await screen.findByText('Work');
    await chooseInEditorMenu(user, 'Select steps');
    await user.press(screen.getByRole('checkbox', { name: 'Select Work' }));
    await user.press(screen.getByRole('checkbox', { name: 'Select Rest' }));
    await user.press(screen.getByRole('button', { name: 'Group selected steps' }));
    await user.press(screen.getByRole('button', { name: 'Done' }));
    await user.press(screen.getByRole('button', { name: 'Collapse Group 1' }));

    expect(screen.queryByRole('button', { name: 'Settings of Work' })).toBeNull();
    expect(screen.getByText('1 min')).toBeOnTheScreen();

    await chooseInEditorMenu(user, 'Insert between steps');
    await user.press(screen.getByRole('button', { name: 'Insert before the group Group 1' }));
    await fillNewStep(user, 'Step', 'Drink water');

    expect(taskApi.tasks[0]?.steps).toMatchObject([
      { title: 'Drink water', groupId: null },
      { title: 'Work', groupId: expect.any(String) },
      { title: 'Rest', groupId: expect.any(String) },
      { title: 'Set break', groupId: null },
    ]);
    expect(taskApi.tasks[0]?.groups).toMatchObject([
      { name: 'Group 1', loopCount: 1, position: 1 },
    ]);
  });

  it('hides the bottom bar of a phone while steps are selected, and shows it again after Done', async () => {
    await withPhoneScreen(async () => {
      const taskApi = new TaskApiFake([toTabataTask(false)]);
      await openTasks(createAppClientsFake({ taskApi }), '/tasks/a');
      const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });
      await screen.findByText('Work');

      expect(screen.getByLabelText('Areas')).toBeOnTheScreen();

      await chooseInEditorMenu(user, 'Select steps');

      expect(screen.queryByLabelText('Areas')).toBeNull();

      await user.press(screen.getByRole('button', { name: 'Done' }));

      expect(screen.getByLabelText('Areas')).toBeOnTheScreen();
    });
  });

  it('shows 1 of 3 loops in the row of a step, and moves a done step', async () => {
    const tabata = toTabataTask(false);
    const steps = tabata.steps.map(step =>
      step.title === 'Rest' ? { ...step, loopCount: 3 } : step
    );
    const taskApi = new TaskApiFake([{ ...tabata, steps }]);
    await openTasks(createAppClientsFake({ taskApi }), '/tasks/a');
    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });
    await checkOffStep(user, 'Rest', '200');

    expect(await screen.findByText('1 of 3')).toBeOnTheScreen();

    await checkOffStep(user, 'Work', '200');
    await screen.findByRole('checkbox', { name: 'Work done' });
    await moveRow('Work', 'moveDown');

    expect(taskApi.tasks[0]?.steps).toMatchObject([
      { title: 'Rest', status: 'ready', finishedLoops: 1 },
      { title: 'Work', status: 'done', timeSpentSeconds: 120 },
      { title: 'Set break', status: 'ready' },
    ]);
  });

  it('adds a step and a step group at the end, and ungroups Round from its page', async () => {
    const taskApi = new TaskApiFake([toTabataTask(true)]);
    await openTasks(createAppClientsFake({ taskApi }), '/tasks/a');
    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });
    await screen.findByText('Round');

    await user.press(screen.getByRole('button', { name: 'Add' }));

    expect(await screen.findByPlaceholderText('Name a step')).toHaveProp('autoFocus', true);

    await fillNewStep(user, 'Step', 'Walk');
    await addToSteps(user, 'Step group', 'Cool down');
    await openStep(user, 'Round');
    await user.press(await screen.findByRole('button', { name: 'Ungroup' }));

    expect(await screen.findByRole('heading', { name: 'Steps' })).toBeOnTheScreen();
    expect(taskApi.tasks[0]?.steps.map(step => [step.title, step.groupId])).toEqual([
      ['Work', null],
      ['Rest', null],
      ['Set break', null],
      ['Walk', null],
    ]);
    expect(taskApi.tasks[0]?.groups).toMatchObject([
      { name: 'Cool down', loopCount: 1, position: 4 },
    ]);
  });

  it('sets a date that moves to the next day, and then a custom repeat of every 2 weeks on Thursday and Saturday', async () => {
    const taskApi = new TaskApiFake([toGymTask('ready')]);
    const clock = new ClockClientFake(new Date('2026-12-18T15:00:00.000Z'));
    await openTasks(createAppClientsFake({ taskApi, clock }), '/tasks/a');
    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });
    await user.press(await screen.findByRole('button', { name: 'Due, No due date' }));
    const dialog = within(screen.getByLabelText('Choose the due date'));
    await user.press(dialog.getByRole('button', { name: 'Tomorrow (Sat 19th)' }));
    await user.press(dialog.getByRole('button', { name: 'If you miss it, Keep it overdue' }));
    await user.press(screen.getByRole('menuitem', { name: /^Move it to the next day/ }));
    await user.press(dialog.getByRole('button', { name: 'Set date' }));

    expect(
      await screen.findByRole('button', { name: 'If missed, Move it to the next day' })
    ).toBeOnTheScreen();
    await user.press(screen.getByRole('button', { name: 'Due, Tomorrow (Sat 19th)' }));
    const again = within(screen.getByLabelText('Choose the due date'));
    await user.press(again.getByRole('button', { name: "Repeat, Doesn't repeat" }));
    await user.press(screen.getByRole('menuitem', { name: 'Custom' }));
    await user.clear(again.getByLabelText('Every'));
    await user.type(again.getByLabelText('Every'), '2');
    await user.press(again.getByRole('button', { name: 'Unit, Days' }));
    await user.press(screen.getByRole('menuitem', { name: 'Weeks' }));
    await user.press(again.getByRole('checkbox', { name: 'Thursday' }));
    await user.press(again.getByRole('button', { name: 'Set repeat' }));
    await user.press(again.getByRole('button', { name: 'Set date' }));

    expect(
      await screen.findByRole('button', { name: 'Repeat, Every 2 weeks on Thu, Sat' })
    ).toBeOnTheScreen();
  });

  it('writes notes and a comment, and shows both in the Notes row', async () => {
    const taskApi = new TaskApiFake([toGymTask('ready')]);
    await openTasks(createAppClientsFake({ taskApi }), '/tasks/a');
    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });
    await user.press(await screen.findByRole('button', { name: /^Notes, / }));
    const field = await screen.findByPlaceholderText('Write notes in Markdown');
    await user.paste(field, 'Go easy on the left knee.\n\n- Use the blue mat\n- Keep **straight**');
    await act(() => jest.advanceTimersByTimeAsync(1000));
    await user.press(screen.getByRole('button', { name: 'Add comment' }));
    await user.paste(screen.getByLabelText('New comment'), 'Felt strong today');
    await act(() => jest.advanceTimersByTimeAsync(3000));

    const notes = within(screen.getByRole('region', { name: 'Notes' }));
    expect(notes.getByText('Use the blue mat')).toBeOnTheScreen();
    expect(notes.getByText('straight')).toBeOnTheScreen();
    expect(screen.getByText('Felt strong today')).toBeOnTheScreen();

    await closeStep(user);

    expect(
      await screen.findByRole('button', { name: 'Notes, Go easy on the left knee., 1 comment' })
    ).toBeOnTheScreen();
  });
});

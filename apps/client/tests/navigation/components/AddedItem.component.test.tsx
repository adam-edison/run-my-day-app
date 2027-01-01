import { act, screen, userEvent } from '@testing-library/react-native';

import { RefusingTaskSaveApiFake } from '../../_fakes/task/refusing-task-save-api.fake';
import { TaskApiFake } from '../../_fakes/task/task-api.fake';
import { createAppClientsFake } from '../../_fixtures/app-clients.fake';
import { readHighlightedRows } from '../../_fixtures/highlighted-rows';
import { withPhoneScreen } from '../../_fixtures/phone-screen';
import { goBackFromAddWindow } from '../../_fixtures/task/add-window';
import { toOneStepTask } from '../../_fixtures/task/one-step-task';
import { toTabataTask } from '../../_fixtures/task/tabata-task';
import { openTasks } from '../../_fixtures/task/task-routes';

beforeEach(() => {
  jest.useFakeTimers();
});

afterEach(() => {
  jest.useRealTimers();
});

describe('the list that opens after an add', () => {
  it.each([
    { from: '/', kind: 'Task', field: 'Task title', list: '/tasks', label: 'Tasks' },
    {
      from: '/history',
      kind: 'Routine',
      field: 'Routine name',
      list: '/routines',
      label: 'Routines',
    },
    { from: '/library', kind: 'Block', field: 'Block name', list: '/blocks', label: 'Blocks' },
    { from: '/blocks', kind: 'Task', field: 'Task title', list: '/tasks', label: 'Tasks' },
    {
      from: '/tasks',
      kind: 'Routine',
      field: 'Routine name',
      list: '/routines',
      label: 'Routines',
    },
    { from: '/routines', kind: 'Block', field: 'Block name', list: '/blocks', label: 'Blocks' },
  ])(
    'opens $list with the new item highlighted for 5 seconds, after you add a $kind from $from on a phone',
    async ({ from, kind, field, list, label }) => {
      await withPhoneScreen(async () => {
        await openTasks(createAppClientsFake(), from);
        const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });
        await user.press(await screen.findByRole('button', { name: 'Add' }));
        await user.press(screen.getByRole('tab', { name: kind }));
        await user.type(screen.getByLabelText(field), 'Evening', { submitEditing: true });
        await screen.findByText('Added "Evening".');
        expect(screen).toHavePathname(from);

        await user.press(screen.getByRole('button', { name: 'Close' }));

        expect(await screen.findByRole('link', { name: 'Evening' })).toBeOnTheScreen();
        expect(screen).toHavePathname(list);
        expect(readHighlightedRows(label)).toEqual(['Evening']);

        await act(() => jest.advanceTimersByTime(5000));

        expect(screen.getByRole('link', { name: 'Evening' })).toBeOnTheScreen();
        expect(readHighlightedRows(label)).toEqual([]);
      });
    }
  );

  it('opens the list of the last item, and highlights only that item', async () => {
    await openTasks(createAppClientsFake(), '/history');
    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });
    await user.press(await screen.findByRole('button', { name: 'Add' }));
    await user.press(screen.getByRole('tab', { name: 'Routine' }));
    await user.type(screen.getByLabelText('Routine name'), 'Gym', { submitEditing: true });
    await screen.findByText('Added "Gym".');
    await user.press(screen.getByRole('tab', { name: 'Task' }));
    await user.type(screen.getByLabelText('Task title'), 'Buy oat milk', { submitEditing: true });
    await screen.findByText('Added "Buy oat milk".');
    await user.type(screen.getByLabelText('Task title'), 'Pay rent', { submitEditing: true });
    await screen.findByText('Added "Pay rent".');

    await goBackFromAddWindow();

    expect(await screen.findByRole('link', { name: 'Buy oat milk' })).toBeOnTheScreen();
    expect(screen).toHavePathname('/tasks');
    expect(readHighlightedRows('Tasks')).toEqual(['Pay rent']);
  });

  it('keeps you on the same page when you add nothing, also after an earlier add', async () => {
    await openTasks(createAppClientsFake(), '/blocks');
    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });
    await user.press(await screen.findByRole('button', { name: 'Add' }));
    await user.type(screen.getByLabelText('Block name'), 'Evening', { submitEditing: true });
    await screen.findByText('Added "Evening".');
    await user.press(screen.getByRole('button', { name: 'Close' }));
    await user.press(screen.getByRole('tab', { name: 'Progress' }));

    await user.press(screen.getByRole('button', { name: 'Add' }));
    await user.type(screen.getByLabelText('Task title'), 'Pay rent');
    await user.press(screen.getByRole('button', { name: 'Close' }));

    expect(screen.queryByLabelText('Add a task')).toBeNull();
    expect(screen).toHavePathname('/history');
  });

  it('opens no list when the app refuses the task', async () => {
    const taskApi = new RefusingTaskSaveApiFake('unauthorized');
    await openTasks(createAppClientsFake({ taskApi }), '/history');
    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });
    await user.press(await screen.findByRole('button', { name: 'Add' }));
    await user.type(screen.getByLabelText('Task title'), 'Pay rent', { submitEditing: true });
    await screen.findByText('Your session expired, so this task was not added. Add it again.');

    await user.press(screen.getByRole('button', { name: 'Close' }));

    expect(screen).toHavePathname('/history');
  });

  it('keeps you on the page of a task when the last thing that you add is a step', async () => {
    const taskApi = new TaskApiFake([toTabataTask(false)]);
    await openTasks(createAppClientsFake({ taskApi }), '/tasks/a');
    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });
    await user.press(await screen.findByRole('button', { name: 'Add' }));
    expect(screen.getByRole('tab', { name: 'Step' })).toBeSelected();
    await user.press(screen.getByRole('tab', { name: 'Task' }));
    await user.type(screen.getByLabelText('Task title'), 'Pay rent', { submitEditing: true });
    await screen.findByText('Added "Pay rent".');
    await user.press(screen.getByRole('tab', { name: 'Step' }));
    await user.type(screen.getByLabelText('Step name'), 'Sweep', { submitEditing: true });
    await screen.findByText('Added "Sweep".');

    await user.press(screen.getByRole('button', { name: 'Close' }));

    expect(screen).toHavePathname('/tasks/a');
    expect(screen.getByText('Sweep')).toBeOnTheScreen();
  });

  it('opens the Tasks page when the last thing that you add on the page of a task is a task', async () => {
    const taskApi = new TaskApiFake([toOneStepTask('a', 'Clean', 'ready')]);
    await openTasks(createAppClientsFake({ taskApi }), '/tasks/a');
    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });
    await user.press(await screen.findByRole('button', { name: 'Add' }));
    await user.press(screen.getByRole('tab', { name: 'Task' }));
    await user.type(screen.getByLabelText('Task title'), 'Pay rent', { submitEditing: true });
    await screen.findByText('Added "Pay rent".');

    await user.press(screen.getByRole('button', { name: 'Close' }));

    expect(await screen.findByRole('link', { name: 'Pay rent' })).toBeOnTheScreen();
    expect(screen).toHavePathname('/tasks');
    expect(readHighlightedRows('Tasks')).toEqual(['Pay rent']);
  });
});

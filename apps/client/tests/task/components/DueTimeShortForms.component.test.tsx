import { act, userEvent, within } from '@testing-library/react-native';
import { screen } from 'expo-router/testing-library';

import { ClockClientFake } from '../../_fakes/clock/clock-client.fake';
import { TaskApiFake } from '../../_fakes/task/task-api.fake';
import { createAppClientsFake } from '../../_fixtures/app-clients.fake';
import { toSavableTask } from '../../_fixtures/task/savable-task';
import { openTasks } from '../../_fixtures/task/task-routes';

const monday = '2026-12-21T15:00:00.000Z';

beforeEach(() => {
  jest.useFakeTimers();
});

afterEach(() => {
  jest.useRealTimers();
});

describe('a due time typed in a short form', () => {
  it('saves 13:34 after 134p and Set date, and brings 17:00 back on Undo', async () => {
    const task = {
      ...toSavableTask('Submit form', 'ready'),
      due: { date: '2026-12-22', time: '17:00', isOptional: false },
    };
    const taskApi = new TaskApiFake([task], monday);
    const clock = new ClockClientFake(new Date(monday));
    await openTasks(createAppClientsFake({ taskApi, clock }), '/tasks/a');
    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });

    await user.press(await screen.findByRole('button', { name: /^Due, / }));
    const dialog = within(screen.getByLabelText('Choose the due date'));
    await user.clear(dialog.getByLabelText('Time'));
    await user.type(dialog.getByLabelText('Time'), '134p');
    await user.press(dialog.getByRole('button', { name: 'Set date' }));
    await act(() => jest.advanceTimersByTimeAsync(1000));
    expect(screen.getByRole('button', { name: /^Due, .* 13:34$/ })).toBeOnTheScreen();
    expect(taskApi.tasks[0]?.due).toEqual({ date: '2026-12-22', time: '13:34', isOptional: false });

    await user.press(screen.getByRole('button', { name: 'Undo' }));
    await act(() => jest.advanceTimersByTimeAsync(1000));

    expect(taskApi.tasks[0]?.due).toEqual(task.due);
  });

  it('shows 09:30 in the field after 930 is typed and the field is left, without saving', async () => {
    const task = {
      ...toSavableTask('Submit form', 'ready'),
      due: { date: '2026-12-22', time: null, isOptional: false },
    };
    const taskApi = new TaskApiFake([task], monday);
    const clock = new ClockClientFake(new Date(monday));
    await openTasks(createAppClientsFake({ taskApi, clock }), '/tasks/a');
    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });

    await user.press(await screen.findByRole('button', { name: /^Due, / }));
    const dialog = within(screen.getByLabelText('Choose the due date'));
    await user.type(dialog.getByLabelText('Time'), '930');

    expect(dialog.getByLabelText('Time')).toHaveDisplayValue('09:30');
    expect(taskApi.savedRequests).toEqual([]);
  });

  it('saves 08:00 after 8a and Enter', async () => {
    const task = {
      ...toSavableTask('Submit form', 'ready'),
      due: { date: '2026-12-22', time: null, isOptional: false },
    };
    const taskApi = new TaskApiFake([task], monday);
    const clock = new ClockClientFake(new Date(monday));
    await openTasks(createAppClientsFake({ taskApi, clock }), '/tasks/a');
    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });

    await user.press(await screen.findByRole('button', { name: /^Due, / }));
    await user.type(screen.getByLabelText('Time'), '8a', { submitEditing: true });
    await act(() => jest.advanceTimersByTimeAsync(1000));

    expect(screen.queryByLabelText('Choose the due date')).toBeNull();
    expect(taskApi.tasks[0]?.due).toEqual({ date: '2026-12-22', time: '08:00', isOptional: false });
  });

  it('keeps 2570 in the open dialog and shows four ways to type 17:00', async () => {
    const task = {
      ...toSavableTask('Submit form', 'ready'),
      due: { date: '2026-12-22', time: null, isOptional: false },
    };
    const taskApi = new TaskApiFake([task], monday);
    const clock = new ClockClientFake(new Date(monday));
    await openTasks(createAppClientsFake({ taskApi, clock }), '/tasks/a');
    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });

    await user.press(await screen.findByRole('button', { name: /^Due, / }));
    const dialog = within(screen.getByLabelText('Choose the due date'));
    await user.type(dialog.getByLabelText('Time'), '2570');
    await user.press(dialog.getByRole('button', { name: 'Set date' }));
    await act(() => jest.advanceTimersByTimeAsync(1000));

    expect(dialog.getByLabelText('Time')).toHaveDisplayValue('2570');
    expect(dialog.getByText('Enter a time, such as 17:00, 1700, 5 PM, or 5p.')).toBeOnTheScreen();
    expect(taskApi.savedRequests).toEqual([]);
  });

  it('adds a new task due at 13:34 after 134p in the form of the + button', async () => {
    const taskApi = new TaskApiFake([], monday);
    const clock = new ClockClientFake(new Date(monday));
    await openTasks(createAppClientsFake({ taskApi, clock }));
    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });

    await user.press(await screen.findByRole('button', { name: 'Add' }));
    await user.type(screen.getByLabelText('Task title'), 'Call the dentist');
    await user.press(screen.getByRole('button', { name: 'Date' }));
    const dialog = within(screen.getByLabelText('Choose the due date'));
    await user.type(dialog.getByLabelText('Date'), '2026-12-22');
    await user.type(dialog.getByLabelText('Time'), '134p');
    await user.press(dialog.getByRole('button', { name: 'Set date' }));
    await user.press(screen.getByRole('button', { name: 'Add task' }));
    await act(() => jest.advanceTimersByTimeAsync(1000));

    expect(taskApi.tasks.map(({ title, due }) => [title, due?.time])).toEqual([
      ['Call the dentist', '13:34'],
    ]);
  });
});

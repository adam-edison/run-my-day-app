import { act, fireEvent, userEvent, within } from '@testing-library/react-native';
import { screen } from 'expo-router/testing-library';

import { TaskApiFake } from '../../_fakes/task/task-api.fake';
import { createAppClientsFake } from '../../_fixtures/app-clients.fake';
import { getOnlyHostElement } from '../../_fixtures/host-element';
import { openTasks } from '../../_fixtures/task/task-routes';

beforeEach(() => {
  jest.useFakeTimers();
});

afterEach(() => {
  jest.useRealTimers();
});

describe('opening and closing the due dialogs in the task editor', () => {
  it('opens the date dialog on a press of the Due row with the current due date and due time', async () => {
    const task = {
      id: 'a',
      createdAt: '2026-12-10T10:00:00.000Z',
      lastCompletedAt: null,
      completionCount: 0,
      status: 'ready' as const,
      priority: 'none' as const,
      notes: '',
      due: { date: '2026-12-19', time: '17:00', isOptional: false },
      repeat: null,
      title: 'Submit form',
      groups: [],
      steps: [
        {
          id: '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f',
          title: 'Submit form',
          estimateSeconds: 300,
          loopCount: 1,
          waitForDone: false,
          groupId: null,
          status: 'ready' as const,
          timeSpentSeconds: null,
          finishedRounds: 0,
          finishedLoops: 0,
        },
      ],
    };
    await openTasks(createAppClientsFake({ taskApi: new TaskApiFake([task]) }), '/tasks/a');
    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });

    await user.press(await screen.findByRole('button', { name: /^Due, / }));

    const dialog = screen.getByLabelText('Choose the due date');
    expect(within(dialog).getByText('Due')).toBeOnTheScreen();
    expect(within(dialog).getByLabelText('Date')).toHaveDisplayValue('2026-12-19');
    expect(within(dialog).getByLabelText('Time')).toHaveDisplayValue('17:00');
  });

  it('closes the date dialog on a close request and keeps the due time it had', async () => {
    const task = {
      id: 'a',
      createdAt: '2026-12-10T10:00:00.000Z',
      lastCompletedAt: null,
      completionCount: 0,
      status: 'ready' as const,
      priority: 'none' as const,
      notes: '',
      due: { date: '2026-12-19', time: '17:00', isOptional: false },
      repeat: null,
      title: 'Submit form',
      groups: [],
      steps: [
        {
          id: '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f',
          title: 'Submit form',
          estimateSeconds: 300,
          loopCount: 1,
          waitForDone: false,
          groupId: null,
          status: 'ready' as const,
          timeSpentSeconds: null,
          finishedRounds: 0,
          finishedLoops: 0,
        },
      ],
    };
    const taskApi = new TaskApiFake([task]);
    await openTasks(createAppClientsFake({ taskApi }), '/tasks/a');
    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });

    await user.press(await screen.findByRole('button', { name: /^Due, / }));
    const timeField = within(screen.getByLabelText('Choose the due date')).getByLabelText('Time');
    await user.clear(timeField);
    await user.type(timeField, '18:00');
    const modal = getOnlyHostElement(node => typeof node.props.onRequestClose === 'function');
    await fireEvent(modal, 'requestClose');
    await act(() => jest.advanceTimersByTimeAsync(1000));

    expect(screen.queryByLabelText('Choose the due date')).toBeNull();
    expect(screen.getByRole('button', { name: 'Due, Sat, Dec 19, 17:00' })).toBeOnTheScreen();
    expect(taskApi.savedRequests).toEqual([]);
  });

  it('closes the date dialog on a press outside it and keeps the due date it had', async () => {
    const task = {
      id: 'a',
      createdAt: '2026-12-10T10:00:00.000Z',
      lastCompletedAt: null,
      completionCount: 0,
      status: 'ready' as const,
      priority: 'none' as const,
      notes: '',
      due: { date: '2026-12-19', time: null, isOptional: false },
      repeat: null,
      title: 'Submit form',
      groups: [],
      steps: [
        {
          id: '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f',
          title: 'Submit form',
          estimateSeconds: 300,
          loopCount: 1,
          waitForDone: false,
          groupId: null,
          status: 'ready' as const,
          timeSpentSeconds: null,
          finishedRounds: 0,
          finishedLoops: 0,
        },
      ],
    };
    const taskApi = new TaskApiFake([task]);
    await openTasks(createAppClientsFake({ taskApi }), '/tasks/a');
    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });

    await user.press(await screen.findByRole('button', { name: /^Due, / }));
    const dateField = within(screen.getByLabelText('Choose the due date')).getByLabelText('Date');
    await user.clear(dateField);
    await user.type(dateField, '2026-12-25');
    const outside = getOnlyHostElement(
      node => node.props['aria-hidden'] === true && typeof node.props.onClick === 'function'
    );
    await user.press(outside);
    await act(() => jest.advanceTimersByTimeAsync(1000));

    expect(screen.queryByLabelText('Choose the due date')).toBeNull();
    expect(screen.getByRole('button', { name: 'Due, Sat, Dec 19' })).toBeOnTheScreen();
    expect(taskApi.savedRequests).toEqual([]);
  });

  it('does not open the date dialog while the delete confirmation is open', async () => {
    const task = {
      id: 'a',
      createdAt: '2026-12-10T10:00:00.000Z',
      lastCompletedAt: null,
      completionCount: 0,
      status: 'ready' as const,
      priority: 'none' as const,
      notes: '',
      due: { date: '2026-12-19', time: null, isOptional: false },
      repeat: null,
      title: 'Submit form',
      groups: [],
      steps: [
        {
          id: '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f',
          title: 'Submit form',
          estimateSeconds: 300,
          loopCount: 1,
          waitForDone: false,
          groupId: null,
          status: 'ready' as const,
          timeSpentSeconds: null,
          finishedRounds: 0,
          finishedLoops: 0,
        },
      ],
    };
    await openTasks(createAppClientsFake({ taskApi: new TaskApiFake([task]) }), '/tasks/a');
    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });

    await user.press(await screen.findByRole('button', { name: 'Archive task' }));
    await user.press(screen.getByRole('button', { name: /^Due, / }));

    expect(screen.queryByLabelText('Choose the due date')).toBeNull();
  });
});

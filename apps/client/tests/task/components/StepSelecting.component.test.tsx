import { userEvent } from '@testing-library/react-native';
import { screen } from 'expo-router/testing-library';

import { TaskApiFake } from '../../_fakes/task/task-api.fake';
import { createAppClientsFake } from '../../_fixtures/app-clients.fake';
import { openTasks } from '../../_fixtures/task/task-routes';

beforeEach(() => {
  jest.useFakeTimers();
});

afterEach(() => {
  jest.useRealTimers();
});
describe('selecting steps in the task editor', () => {
  it('selects every step, turns Select all into Select none, and offers paste only once steps are copied', async () => {
    const task = {
      id: 'a',
      createdAt: '2026-12-10T10:00:00.000Z',
      lastCompletedAt: null,
      completionCount: 0,
      status: 'ready' as const,
      priority: 'none' as const,
      notes: '',
      due: null,
      repeat: null,
      title: 'Clean kitchen',
      groups: [],
      steps: [
        {
          id: '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f',
          title: 'Dishes',
          estimateSeconds: 600,
          loopCount: 1,
          waitForDone: false,
          groupId: null,
          status: 'ready' as const,
          timeSpentSeconds: null,
          finishedRounds: 0,
          finishedLoops: 0,
        },
        {
          id: '8a2d3e4f-5c6b-4d7e-9fa0-1b2c3d4e5f60',
          title: 'Counters',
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
    await screen.findByDisplayValue('Dishes');

    await user.press(screen.getByRole('button', { name: 'Select steps' }));

    expect(screen.getByText('0 selected')).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: 'Copy' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Paste' })).toBeDisabled();

    await user.press(screen.getByRole('button', { name: 'Select all' }));

    expect(screen.getByText('2 selected')).toBeOnTheScreen();
    expect(screen.getByRole('checkbox', { name: 'Select Dishes' })).toBeChecked();
    expect(screen.queryByRole('button', { name: 'Select all' })).not.toBeOnTheScreen();

    await user.press(screen.getByRole('button', { name: 'Copy' }));

    expect(screen.getByRole('button', { name: 'Paste' })).toBeEnabled();

    await user.press(screen.getByRole('button', { name: 'Select none' }));

    expect(screen.getByText('0 selected · 2 steps copied')).toBeOnTheScreen();
    expect(screen.getByRole('checkbox', { name: 'Select Counters' })).not.toBeChecked();
    expect(screen.getByRole('button', { name: 'Select all' })).toBeOnTheScreen();
  });

  it('swaps the select button for the bar, and back when selecting is done', async () => {
    const task = {
      id: 'a',
      createdAt: '2026-12-10T10:00:00.000Z',
      lastCompletedAt: null,
      completionCount: 0,
      status: 'ready' as const,
      priority: 'none' as const,
      notes: '',
      due: null,
      repeat: null,
      title: 'Clean kitchen',
      groups: [],
      steps: [
        {
          id: '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f',
          title: 'Dishes',
          estimateSeconds: 600,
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
    await screen.findByDisplayValue('Dishes');

    expect(screen.queryByRole('toolbar', { name: 'Selected steps' })).toBeNull();

    await user.press(screen.getByRole('button', { name: 'Select steps' }));

    expect(screen.queryByRole('button', { name: 'Select steps' })).toBeNull();
    expect(screen.queryByLabelText('Move Dishes')).toBeNull();

    await user.press(screen.getByRole('button', { name: 'Done' }));

    expect(screen.queryByRole('toolbar', { name: 'Selected steps' })).toBeNull();
    expect(screen.queryByRole('checkbox', { name: 'Select Dishes' })).toBeNull();
    expect(screen.getByLabelText('Move Dishes')).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: 'Select steps' })).toBeOnTheScreen();
  });
});

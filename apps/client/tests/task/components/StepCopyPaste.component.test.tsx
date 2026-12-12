import { act, userEvent } from '@testing-library/react-native';
import { router } from 'expo-router';
import { screen } from 'expo-router/testing-library';

import { IdClientFake } from '../../_fakes/id/id-client.fake';
import { TaskApiFake } from '../../_fakes/task/task-api.fake';
import { createAppClientsFake } from '../../_fixtures/app-clients.fake';
import { openTasks } from '../../_fixtures/task/task-routes';

beforeEach(() => {
  jest.useFakeTimers();
});

afterEach(() => {
  jest.useRealTimers();
});

describe('copying and pasting steps in the task editor', () => {
  it('copies two steps, keeps them selected, pastes them after the last one, and saves new steps', async () => {
    const task = {
      id: 'a',
      createdAt: '2026-12-10T10:00:00.000Z',
      due: null,
      title: 'Clean kitchen',
      steps: [
        { id: '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f', title: 'Dishes', estimateSeconds: 600 },
        { id: '8a2d3e4f-5c6b-4d7e-9fa0-1b2c3d4e5f60', title: 'Counters', estimateSeconds: 300 },
        { id: '9b3e4f50-6d7c-4e8f-a0b1-2c3d4e5f6071', title: 'Floor', estimateSeconds: 900 },
      ],
    };
    const taskApi = new TaskApiFake([task]);
    const ids = new IdClientFake([
      '3c5e7a9b-2d4f-4b6c-8d0e-1f2a3b4c5d6e',
      '4d6f8a0b-3e5a-4c7d-9e1f-2a3b4c5d6e7f',
      '6e8a0c2d-4f6b-4d8e-a0b1-c2d3e4f5a6b7',
    ]);
    await openTasks(createAppClientsFake({ taskApi, ids }), '/tasks/a');
    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });
    await screen.findByDisplayValue('Dishes');

    await user.press(screen.getByRole('button', { name: 'Select steps' }));
    await user.press(screen.getByRole('checkbox', { name: 'Select Counters' }));
    await user.press(screen.getByRole('checkbox', { name: 'Select Dishes' }));
    await user.press(screen.getByRole('button', { name: 'Copy' }));

    expect(screen.getByText('2 selected · 2 steps copied')).toBeOnTheScreen();
    expect(screen.getByRole('checkbox', { name: 'Select Counters' })).toBeChecked();

    await user.press(screen.getByRole('button', { name: 'Paste' }));
    await user.press(screen.getByRole('button', { name: 'Paste after Counters' }));

    expect(screen.getByLabelText('Step 3')).toHaveDisplayValue('Dishes');
    expect(screen.getByLabelText('Step 4')).toHaveDisplayValue('Counters');
    expect(screen.getByLabelText('Step 5')).toHaveDisplayValue('Floor');

    await user.press(screen.getByRole('button', { name: 'Done' }));

    expect(taskApi.savedRequests[0]?.steps).toEqual([
      { id: '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f', title: 'Dishes', estimateSeconds: 600 },
      { id: '8a2d3e4f-5c6b-4d7e-9fa0-1b2c3d4e5f60', title: 'Counters', estimateSeconds: 300 },
      { id: '4d6f8a0b-3e5a-4c7d-9e1f-2a3b4c5d6e7f', title: 'Dishes', estimateSeconds: 600 },
      { id: '6e8a0c2d-4f6b-4d8e-a0b1-c2d3e4f5a6b7', title: 'Counters', estimateSeconds: 300 },
      { id: '9b3e4f50-6d7c-4e8f-a0b1-2c3d4e5f6071', title: 'Floor', estimateSeconds: 900 },
    ]);
  });

  it('pastes before the first selected step, and at the end whatever is selected', async () => {
    const task = {
      id: 'a',
      createdAt: '2026-12-10T10:00:00.000Z',
      due: null,
      title: 'Clean kitchen',
      steps: [
        { id: '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f', title: 'Dishes', estimateSeconds: 600 },
        { id: '8a2d3e4f-5c6b-4d7e-9fa0-1b2c3d4e5f60', title: 'Counters', estimateSeconds: 300 },
      ],
    };
    await openTasks(createAppClientsFake({ taskApi: new TaskApiFake([task]) }), '/tasks/a');
    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });
    await screen.findByDisplayValue('Dishes');

    await user.press(screen.getByRole('button', { name: 'Select steps' }));
    await user.press(screen.getByRole('checkbox', { name: 'Select Counters' }));
    await user.press(screen.getByRole('button', { name: 'Copy' }));
    await user.press(screen.getByRole('button', { name: 'Paste' }));
    await user.press(screen.getByRole('button', { name: 'Paste before Counters' }));
    await user.press(screen.getByRole('button', { name: 'Paste' }));
    await user.press(screen.getByRole('button', { name: 'Paste at the end' }));

    expect(screen.getByLabelText('Step 1')).toHaveDisplayValue('Dishes');
    expect(screen.getByLabelText('Step 2')).toHaveDisplayValue('Counters');
    expect(screen.getByLabelText('Step 3')).toHaveDisplayValue('Counters');
    expect(screen.getByLabelText('Step 4')).toHaveDisplayValue('Counters');
  });

  it('selects every step, turns Select all into Select none, and offers paste only once steps are copied', async () => {
    const task = {
      id: 'a',
      createdAt: '2026-12-10T10:00:00.000Z',
      due: null,
      title: 'Clean kitchen',
      steps: [
        { id: '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f', title: 'Dishes', estimateSeconds: 600 },
        { id: '8a2d3e4f-5c6b-4d7e-9fa0-1b2c3d4e5f60', title: 'Counters', estimateSeconds: 300 },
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

  it('keeps copied steps after leaving the task and pastes them into another task', async () => {
    const kitchen = {
      id: 'a',
      createdAt: '2026-12-10T10:00:00.000Z',
      due: null,
      title: 'Clean kitchen',
      steps: [
        { id: '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f', title: 'Dishes', estimateSeconds: 600 },
      ],
    };
    const bathroom = {
      id: 'b',
      createdAt: '2026-12-10T11:00:00.000Z',
      due: null,
      title: 'Clean bathroom',
      steps: [{ id: '8a2d3e4f-5c6b-4d7e-9fa0-1b2c3d4e5f60', title: 'Sink', estimateSeconds: 300 }],
    };
    const clients = createAppClientsFake({ taskApi: new TaskApiFake([kitchen, bathroom]) });
    await openTasks(clients, '/tasks/a');
    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });
    await screen.findByDisplayValue('Dishes');

    await user.press(screen.getByRole('button', { name: 'Select steps' }));
    await user.press(screen.getByRole('checkbox', { name: 'Select Dishes' }));
    await user.press(screen.getByRole('button', { name: 'Copy' }));
    await act(() => router.push('/tasks/b'));
    await screen.findByDisplayValue('Sink');
    await user.press(screen.getByRole('button', { name: 'Select steps' }));

    expect(screen.getByText('0 selected · 1 step copied')).toBeOnTheScreen();

    await user.press(screen.getByRole('button', { name: 'Paste' }));
    await user.press(screen.getByRole('button', { name: 'Paste at the end' }));

    expect(screen.getByLabelText('Step 2')).toHaveDisplayValue('Dishes');
  });

  it('swaps the select button for the bar, and back when selecting is done', async () => {
    const task = {
      id: 'a',
      createdAt: '2026-12-10T10:00:00.000Z',
      due: null,
      title: 'Clean kitchen',
      steps: [
        { id: '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f', title: 'Dishes', estimateSeconds: 600 },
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

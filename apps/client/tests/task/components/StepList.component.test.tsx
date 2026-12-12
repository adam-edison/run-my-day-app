import { userEvent } from '@testing-library/react-native';
import { screen } from 'expo-router/testing-library';

import { TaskApiFake } from '../../_fakes/task/task-api.fake';
import { createAppClientsFake } from '../../_fixtures/app-clients.fake';
import { openTasks } from '../../_fixtures/task/task-routes';

describe('step list in the task editor', () => {
  it('adds two steps titled with their numbers, renames them, shows the estimate, and saves them in order', async () => {
    const task = {
      id: 'a',
      createdAt: '2026-12-10T10:00:00.000Z',
      title: 'Clean kitchen',
      steps: [
        { id: '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f', title: 'Dishes', estimateSeconds: 600 },
      ],
    };
    const taskApi = new TaskApiFake([task]);
    await openTasks(createAppClientsFake({ taskApi }), '/tasks/a');
    const user = userEvent.setup();
    await screen.findByDisplayValue('Dishes');

    await user.press(screen.getByRole('button', { name: 'Add step' }));

    expect(screen.getByLabelText('Step 2')).toHaveDisplayValue('Step 2');

    await user.clear(screen.getByLabelText('Step 2'));
    await user.type(screen.getByLabelText('Step 2'), 'Counters');
    await user.press(screen.getByRole('button', { name: 'Add step' }));
    await user.clear(screen.getByLabelText('Step 3'));
    await user.type(screen.getByLabelText('Step 3'), 'Floor');

    expect(screen.getByText('3 steps · 20 min')).toBeOnTheScreen();
    expect(screen.getByText('3', { includeHiddenElements: true })).toBeOnTheScreen();

    await user.press(screen.getByRole('button', { name: 'Save' }));

    expect(taskApi.savedRequests).toEqual([
      {
        id: 'a',
        title: 'Clean kitchen',
        steps: [
          { id: '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f', title: 'Dishes', estimateSeconds: 600 },
          { title: 'Counters', estimateSeconds: 300 },
          { title: 'Floor', estimateSeconds: 300 },
        ],
      },
    ]);
  });

  it('moves a step up and down and saves the new order', async () => {
    const task = {
      id: 'a',
      createdAt: '2026-12-10T10:00:00.000Z',
      title: 'Clean kitchen',
      steps: [
        { id: '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f', title: 'Dishes', estimateSeconds: 600 },
        { id: '8a2d3e4f-5c6b-4d7e-9fa0-1b2c3d4e5f60', title: 'Counters', estimateSeconds: 300 },
        { id: '9b3e4f50-6d7c-4e8f-a0b1-2c3d4e5f6071', title: 'Floor', estimateSeconds: 600 },
      ],
    };
    const taskApi = new TaskApiFake([task]);
    await openTasks(createAppClientsFake({ taskApi }), '/tasks/a');
    const user = userEvent.setup();
    await screen.findByDisplayValue('Dishes');

    await user.press(screen.getByRole('button', { name: 'Move Floor up' }));
    await user.press(screen.getByRole('button', { name: 'Move Floor up' }));
    await user.press(screen.getByRole('button', { name: 'Move Dishes down' }));

    expect(screen.getByLabelText('Step 1')).toHaveDisplayValue('Floor');
    expect(screen.getByLabelText('Step 2')).toHaveDisplayValue('Counters');
    expect(screen.getByLabelText('Step 3')).toHaveDisplayValue('Dishes');
    expect(screen.getByRole('button', { name: 'Move Floor up' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Move Dishes down' })).toBeDisabled();

    await user.press(screen.getByRole('button', { name: 'Save' }));

    expect(taskApi.savedRequests[0]?.steps.map(step => step.title)).toEqual([
      'Floor',
      'Counters',
      'Dishes',
    ]);
  });

  it('deletes selected steps after confirming, and refuses to delete every step', async () => {
    const task = {
      id: 'a',
      createdAt: '2026-12-10T10:00:00.000Z',
      title: 'Clean kitchen',
      steps: [
        { id: '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f', title: 'Dishes', estimateSeconds: 600 },
        { id: '8a2d3e4f-5c6b-4d7e-9fa0-1b2c3d4e5f60', title: 'Counters', estimateSeconds: 300 },
      ],
    };
    const taskApi = new TaskApiFake([task]);
    await openTasks(createAppClientsFake({ taskApi }), '/tasks/a');
    const user = userEvent.setup();
    await screen.findByDisplayValue('Dishes');

    await user.press(screen.getByRole('button', { name: 'Select steps' }));
    await user.press(screen.getByRole('checkbox', { name: 'Select Counters' }));
    await user.press(screen.getByRole('button', { name: 'Delete selected steps' }));

    expect(screen.getByText('Delete 1 step?')).toBeOnTheScreen();

    await user.press(screen.getByRole('button', { name: 'Delete' }));

    expect(screen.queryByDisplayValue('Counters')).toBeNull();
    expect(screen.getByText('1 step · 10 min')).toBeOnTheScreen();

    await user.press(screen.getByRole('button', { name: 'Select all' }));
    await user.press(screen.getByRole('button', { name: 'Delete selected steps' }));
    await user.press(screen.getByRole('button', { name: 'Delete' }));

    expect(screen.getByRole('alert')).toHaveTextContent('A task needs at least one step.');
    expect(screen.getByDisplayValue('Dishes')).toBeOnTheScreen();
  });

  it('locks step titles, lengths, and move buttons while selecting', async () => {
    const task = {
      id: 'a',
      createdAt: '2026-12-10T10:00:00.000Z',
      title: 'Clean kitchen',
      steps: [
        { id: '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f', title: 'Dishes', estimateSeconds: 600 },
        { id: '8a2d3e4f-5c6b-4d7e-9fa0-1b2c3d4e5f60', title: 'Counters', estimateSeconds: 300 },
      ],
    };
    await openTasks(createAppClientsFake({ taskApi: new TaskApiFake([task]) }), '/tasks/a');
    const user = userEvent.setup();
    await screen.findByDisplayValue('Dishes');

    await user.press(screen.getByRole('button', { name: 'Select steps' }));

    expect(screen.getByLabelText('Step 1')).not.toBeEnabled();
    expect(
      screen.getByRole('button', { name: 'Change the length of Dishes, 10 min' })
    ).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Move Dishes down' })).toBeDisabled();

    await user.press(screen.getByRole('button', { name: 'Done' }));

    expect(screen.getByLabelText('Step 1')).toBeEnabled();
    expect(screen.getByRole('button', { name: 'Move Dishes down' })).toBeEnabled();
  });

  it('shows a step title error and keeps a cleared step without saving it', async () => {
    const task = {
      id: 'a',
      createdAt: '2026-12-10T10:00:00.000Z',
      title: 'Clean kitchen',
      steps: [
        { id: '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f', title: 'Dishes', estimateSeconds: 600 },
      ],
    };
    const taskApi = new TaskApiFake([task]);
    await openTasks(createAppClientsFake({ taskApi }), '/tasks/a');
    const user = userEvent.setup();
    await screen.findByDisplayValue('Dishes');

    await user.press(screen.getByRole('button', { name: 'Add step' }));
    await user.clear(screen.getByLabelText('Step 2'));
    await user.press(screen.getByRole('button', { name: 'Save' }));

    expect(await screen.findByRole('alert')).toHaveTextContent('Step 2: Enter a title.');
    expect(screen.getByLabelText('Step 2')).toHaveDisplayValue('');
    expect(taskApi.savedRequests).toEqual([]);
  });
});

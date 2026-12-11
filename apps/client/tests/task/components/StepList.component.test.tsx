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
      due: null,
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
        due: null,
      },
    ]);
  });

  it('moves a step up and down and saves the new order', async () => {
    const task = {
      id: 'a',
      createdAt: '2026-12-10T10:00:00.000Z',
      due: null,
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

  it('shows checkboxes in select mode, copies two steps, pastes them after another step, and saves them as new steps', async () => {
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
    await openTasks(createAppClientsFake({ taskApi }), '/tasks/a');
    const user = userEvent.setup();
    await screen.findByDisplayValue('Dishes');

    expect(screen.queryByRole('checkbox', { name: 'Select Floor' })).toBeNull();
    expect(screen.queryByRole('button', { name: 'Paste after Counters' })).toBeNull();

    await user.press(screen.getByRole('button', { name: 'Select steps' }));
    await user.press(screen.getByRole('checkbox', { name: 'Select Floor' }));
    await user.press(screen.getByRole('checkbox', { name: 'Select Dishes' }));

    expect(screen.getByRole('checkbox', { name: 'Select Floor' })).toBeChecked();

    await user.press(screen.getByRole('button', { name: 'Copy 2 steps' }));

    expect(screen.getByText('2 steps copied')).toBeOnTheScreen();
    expect(screen.queryByRole('checkbox', { name: 'Select Floor' })).toBeNull();

    await user.press(screen.getByRole('button', { name: 'Paste after Counters' }));

    expect(screen.getByLabelText('Step 1')).toHaveDisplayValue('Dishes');
    expect(screen.getByLabelText('Step 2')).toHaveDisplayValue('Counters');
    expect(screen.getByLabelText('Step 3')).toHaveDisplayValue('Dishes');
    expect(screen.getByLabelText('Step 4')).toHaveDisplayValue('Floor');
    expect(screen.getByLabelText('Step 5')).toHaveDisplayValue('Floor');
    expect(screen.getByText('5 steps · 55 min')).toBeOnTheScreen();

    await user.press(screen.getByRole('button', { name: 'Save' }));

    expect(taskApi.savedRequests[0]?.steps).toEqual([
      { id: '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f', title: 'Dishes', estimateSeconds: 600 },
      { id: '8a2d3e4f-5c6b-4d7e-9fa0-1b2c3d4e5f60', title: 'Counters', estimateSeconds: 300 },
      { title: 'Dishes', estimateSeconds: 600 },
      { title: 'Floor', estimateSeconds: 900 },
      { id: '9b3e4f50-6d7c-4e8f-a0b1-2c3d4e5f6071', title: 'Floor', estimateSeconds: 900 },
    ]);
  });

  it('deletes a step and refuses to delete the last step', async () => {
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
    const taskApi = new TaskApiFake([task]);
    await openTasks(createAppClientsFake({ taskApi }), '/tasks/a');
    const user = userEvent.setup();
    await screen.findByDisplayValue('Dishes');

    await user.press(screen.getByRole('button', { name: 'Delete Counters' }));

    expect(screen.queryByDisplayValue('Counters')).toBeNull();
    expect(screen.getByText('1 step · 10 min')).toBeOnTheScreen();

    await user.press(screen.getByRole('button', { name: 'Delete Dishes' }));

    expect(screen.getByRole('alert')).toHaveTextContent('A task needs at least one step.');
    expect(screen.getByDisplayValue('Dishes')).toBeOnTheScreen();
  });

  it('shows a step title error and keeps a cleared step without saving it', async () => {
    const task = {
      id: 'a',
      createdAt: '2026-12-10T10:00:00.000Z',
      due: null,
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

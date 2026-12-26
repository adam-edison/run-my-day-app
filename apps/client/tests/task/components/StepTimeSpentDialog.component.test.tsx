import { userEvent } from '@testing-library/react-native';
import { screen } from 'expo-router/testing-library';

import { TaskApiFake } from '../../_fakes/task/task-api.fake';
import { createAppClientsFake } from '../../_fixtures/app-clients.fake';
import { openTasks } from '../../_fixtures/task/task-routes';

describe('time spent question', () => {
  it('suggests the step estimate and marks the step and its task done with it', async () => {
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
      title: 'Buy stamps',
      groups: [],
      steps: [
        {
          id: '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f',
          title: 'Buy stamps',
          estimateSeconds: 1200,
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
    const user = userEvent.setup();
    await screen.findByLabelText('Title');

    await user.press(screen.getByRole('checkbox', { name: 'Mark Buy stamps done' }));

    expect(screen.getByText('How long did it take?')).toBeOnTheScreen();
    expect(screen.getByText('Suggested answer for Buy stamps: 20 min.')).toBeOnTheScreen();
    expect(screen.getByLabelText('Time spent')).toHaveDisplayValue('00h 20m 00s');

    await user.press(screen.getByRole('button', { name: 'Mark done' }));

    expect(
      await screen.findByRole('checkbox', { name: 'Buy stamps done', checked: true })
    ).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Status, Done' })).toBeOnTheScreen();
    expect(screen.queryByText('Unsaved changes')).toBeNull();
    expect(taskApi.stepDoneRequests).toMatchObject([
      { id: 'a', stepId: '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f', timeSpentSeconds: 1200 },
    ]);
  });

  it('replaces the suggestion with a typed time of 35 minutes', async () => {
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
      title: 'Buy stamps',
      groups: [],
      steps: [
        {
          id: '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f',
          title: 'Buy stamps',
          estimateSeconds: 1200,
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
    const user = userEvent.setup();
    await screen.findByLabelText('Title');

    await user.press(screen.getByRole('checkbox', { name: 'Mark Buy stamps done' }));
    await user.press(screen.getByRole('button', { name: '3' }));
    await user.press(screen.getByRole('button', { name: '5' }));
    await user.press(screen.getByRole('button', { name: '0' }));
    await user.press(screen.getByRole('button', { name: '0' }));

    expect(screen.getByLabelText('Time spent')).toHaveDisplayValue('00h 35m 00s');

    await user.press(screen.getByRole('button', { name: 'Mark done' }));

    expect(
      await screen.findByRole('checkbox', { name: 'Buy stamps done', checked: true })
    ).toBeOnTheScreen();
    expect(taskApi.stepDoneRequests).toMatchObject([
      { id: 'a', stepId: '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f', timeSpentSeconds: 2100 },
    ]);
  });

  it('marks a step done with no time spent after the suggestion is cleared', async () => {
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
          title: 'Floor',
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
    const taskApi = new TaskApiFake([task]);
    await openTasks(createAppClientsFake({ taskApi }), '/tasks/a');
    const user = userEvent.setup();
    await screen.findByLabelText('Title');

    await user.press(screen.getByRole('checkbox', { name: 'Mark Dishes done' }));
    await user.press(screen.getByRole('button', { name: 'Clear the suggested time' }));

    expect(screen.getByLabelText('Time spent')).toHaveDisplayValue('');
    expect(screen.getByPlaceholderText('No time spent')).toBeOnTheScreen();

    await user.press(screen.getByRole('button', { name: 'Mark done' }));

    expect(
      await screen.findByRole('checkbox', { name: 'Dishes done', checked: true })
    ).toBeOnTheScreen();
    expect(screen.getByRole('checkbox', { name: 'Mark Floor done', checked: false })).toBeEnabled();
    expect(screen.getByRole('button', { name: 'Status, Ready' })).toBeOnTheScreen();
    expect(taskApi.stepDoneRequests).toMatchObject([
      { id: 'a', stepId: '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f', timeSpentSeconds: null },
    ]);
  });

  it('closes without marking the step done when canceled', async () => {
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
      title: 'Buy stamps',
      groups: [],
      steps: [
        {
          id: '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f',
          title: 'Buy stamps',
          estimateSeconds: 1200,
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
    const user = userEvent.setup();
    await screen.findByLabelText('Title');

    await user.press(screen.getByRole('checkbox', { name: 'Mark Buy stamps done' }));
    await user.press(screen.getByRole('button', { name: 'Cancel' }));

    expect(screen.queryByText('How long did it take?')).toBeNull();
    expect(
      screen.getByRole('checkbox', { name: 'Mark Buy stamps done', checked: false })
    ).toBeOnTheScreen();
    expect(taskApi.stepDoneRequests).toEqual([]);
  });
});

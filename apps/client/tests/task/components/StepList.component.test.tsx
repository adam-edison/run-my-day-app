import { act, userEvent } from '@testing-library/react-native';
import { screen } from 'expo-router/testing-library';

import { TaskApiFake } from '../../_fakes/task/task-api.fake';
import { createAppClientsFake } from '../../_fixtures/app-clients.fake';
import { moveRow } from '../../_fixtures/form/move-row';
import { addToSteps, closeStep, openStep } from '../../_fixtures/task/step-list';
import { openTasks } from '../../_fixtures/task/task-routes';

beforeEach(() => {
  jest.useFakeTimers();
});

afterEach(() => {
  jest.useRealTimers();
});

describe('step list in the task editor', () => {
  it('adds two steps with their names, shows the estimate, and saves them in order', async () => {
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
    const taskApi = new TaskApiFake([task]);
    await openTasks(createAppClientsFake({ taskApi }), '/tasks/a');
    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });
    await screen.findByText('Dishes');

    await addToSteps(user, 'Step', 'Counters');
    await addToSteps(user, 'Step', 'Floor');

    expect(screen.getByLabelText('Step 2')).toHaveTextContent('Counters');
    expect(screen.getByLabelText('Step 3')).toHaveTextContent('Floor');

    expect(screen.getByText('3 steps, 20 min')).toBeOnTheScreen();
    expect(screen.getByText('3', { includeHiddenElements: true })).toBeOnTheScreen();

    await act(() => jest.advanceTimersByTimeAsync(1000));

    expect(taskApi.savedRequests.at(-1)?.steps).toEqual([
      {
        id: '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f',
        title: 'Dishes',
        estimateSeconds: 600,
        loopCount: 1,
        waitForDone: false,
        groupId: null,
      },
      {
        id: expect.any(String),
        title: 'Counters',
        estimateSeconds: 300,
        loopCount: 1,
        waitForDone: false,
        groupId: null,
      },
      {
        id: expect.any(String),
        title: 'Floor',
        estimateSeconds: 300,
        loopCount: 1,
        waitForDone: false,
        groupId: null,
      },
    ]);
    expect(taskApi.tasks[0]?.steps.map(step => step.title)).toEqual([
      'Dishes',
      'Counters',
      'Floor',
    ]);
  });

  it('moves a step up and down and saves the new order', async () => {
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
        {
          id: '9b3e4f50-6d7c-4e8f-a0b1-2c3d4e5f6071',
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
    await screen.findByText('Dishes');

    await moveRow('Floor', 'moveUp');
    await moveRow('Floor', 'moveUp');
    await moveRow('Dishes', 'moveDown');

    expect(screen.getByLabelText('Step 1')).toHaveTextContent('Floor');
    expect(screen.getByLabelText('Step 2')).toHaveTextContent('Counters');
    expect(screen.getByLabelText('Step 3')).toHaveTextContent('Dishes');

    expect(taskApi.savedRequests.at(-1)?.steps.map(step => step.title)).toEqual([
      'Floor',
      'Counters',
      'Dishes',
    ]);
  });

  it('shows a step title error and does not save a cleared step title', async () => {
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
    const taskApi = new TaskApiFake([task]);
    await openTasks(createAppClientsFake({ taskApi }), '/tasks/a');
    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });
    await screen.findByText('Dishes');

    await openStep(user, 'Dishes');
    const name = await screen.findByLabelText('Step name');
    await user.clear(name);
    await act(() => jest.advanceTimersByTimeAsync(5000));

    expect(screen.getByRole('alert')).toHaveTextContent('Step 1: Enter a title.');
    await closeStep(user);

    expect(await screen.findByRole('alert')).toHaveTextContent('Step 1: Enter a title.');
    expect(screen.getByLabelText('Step 1')).toHaveTextContent('Step title');
    expect(taskApi.tasks[0]?.steps.map(step => step.title)).toEqual(['Dishes']);
  });
});

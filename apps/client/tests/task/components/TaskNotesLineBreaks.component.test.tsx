import { userEvent } from '@testing-library/react-native';
import { screen, within } from 'expo-router/testing-library';

import { TaskApiFake } from '../../_fakes/task/task-api.fake';
import { createAppClientsFake } from '../../_fixtures/app-clients.fake';
import { openTasks } from '../../_fixtures/task/task-routes';

beforeEach(() => {
  jest.useFakeTimers();
});

afterEach(() => {
  jest.useRealTimers();
});

describe('line breaks in task notes', () => {
  it('shows notes with a single line break on two lines, and their Markdown when they are pressed', async () => {
    const task = {
      id: 'a',
      createdAt: '2026-12-10T10:00:00.000Z',
      lastCompletedAt: null,
      completionCount: 0,
      status: 'ready' as const,
      priority: 'none' as const,
      notes: 'Turn off the water.\nPut a bucket under the pipe.',
      due: null,
      repeat: null,
      title: 'Fix sink',
      groups: [],
      steps: [
        {
          id: '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f',
          title: 'Fix sink',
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
    await openTasks(createAppClientsFake({ taskApi: new TaskApiFake([task]) }), '/tasks/a/notes');
    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });
    const notes = await screen.findByRole('region', { name: 'Notes' });

    expect(
      within(notes).getByText('Turn off the water.\nPut a bucket under the pipe.', {
        normalizer: text => text,
      })
    ).toBeOnTheScreen();

    await user.press(notes);

    expect(screen.getByPlaceholderText('Write notes in Markdown')).toHaveProp(
      'value',
      'Turn off the water.\nPut a bucket under the pipe.'
    );
  });

  it('shows the notes of a Done task with a single line break on two lines', async () => {
    const task = {
      id: 'a',
      createdAt: '2026-12-10T10:00:00.000Z',
      lastCompletedAt: null,
      completionCount: 0,
      status: 'done' as const,
      priority: 'none' as const,
      notes: 'Turn off the water.\nPut a bucket under the pipe.',
      due: null,
      repeat: null,
      title: 'Fix sink',
      groups: [],
      steps: [
        {
          id: '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f',
          title: 'Fix sink',
          estimateSeconds: 300,
          loopCount: 1,
          waitForDone: false,
          groupId: null,
          status: 'done' as const,
          timeSpentSeconds: 300,
          finishedRounds: 0,
          finishedLoops: 0,
        },
      ],
    };
    await openTasks(createAppClientsFake({ taskApi: new TaskApiFake([task]) }), '/tasks/a/notes');
    const notes = await screen.findByRole('region', { name: 'Notes' });

    expect(
      within(notes).getByText('Turn off the water.\nPut a bucket under the pipe.', {
        normalizer: text => text,
      })
    ).toBeOnTheScreen();
  });
});

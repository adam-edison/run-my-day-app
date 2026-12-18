import { act, userEvent } from '@testing-library/react-native';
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

describe('task notes in the task editor', () => {
  it('shows a heading, a list, a link, and a closed collapsible section as formatted text', async () => {
    const task = {
      id: 'a',
      createdAt: '2026-12-10T10:00:00.000Z',
      lastCompletedAt: null,
      status: 'ready' as const,
      priority: 'none' as const,
      notes: [
        '## Parts',
        '',
        '- Washer',
        '- [Sink manual](https://example.com/sink)',
        '',
        '<details>',
        '<summary>Old part numbers</summary>',
        'WX-12',
        '</details>',
      ].join('\n'),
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
        },
      ],
    };
    await openTasks(createAppClientsFake({ taskApi: new TaskApiFake([task]) }), '/tasks/a');
    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });
    const notes = await screen.findByRole('region', { name: 'Notes' });

    expect(within(notes).getByRole('heading', { name: 'Parts' })).toBeOnTheScreen();
    expect(within(notes).getAllByText('•', { includeHiddenElements: true })).toHaveLength(2);
    expect(within(notes).getByText('Washer')).toBeOnTheScreen();
    expect(within(notes).getByRole('link', { name: 'Sink manual' })).toHaveProp(
      'href',
      'https://example.com/sink'
    );
    expect(within(notes).queryByText('WX-12')).toBeNull();
    expect(within(notes).queryByText(/<details>/)).toBeNull();

    await user.press(within(notes).getByRole('button', { name: 'Old part numbers' }));

    expect(within(notes).getByText('WX-12')).toBeOnTheScreen();
    expect(screen.queryByPlaceholderText('Write notes in Markdown')).toBeNull();
  });

  it('shows a script element in the notes as plain text that does not run', async () => {
    const task = {
      id: 'a',
      createdAt: '2026-12-10T10:00:00.000Z',
      lastCompletedAt: null,
      status: 'ready' as const,
      priority: 'none' as const,
      notes: '<script>globalThis.notesRan = true</script>',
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
        },
      ],
    };
    await openTasks(createAppClientsFake({ taskApi: new TaskApiFake([task]) }), '/tasks/a');
    const notes = await screen.findByRole('region', { name: 'Notes' });

    expect(
      within(notes).getByText('<script>globalThis.notesRan = true</script>')
    ).toBeOnTheScreen();
    expect('notesRan' in globalThis).toBe(false);
  });

  it('saves notes typed in the empty Notes field, and shows them formatted when typing ends', async () => {
    const task = {
      id: 'a',
      createdAt: '2026-12-10T10:00:00.000Z',
      lastCompletedAt: null,
      status: 'ready' as const,
      priority: 'none' as const,
      notes: '',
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
        },
      ],
    };
    const taskApi = new TaskApiFake([task]);
    await openTasks(createAppClientsFake({ taskApi }), '/tasks/a');
    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });
    const field = await screen.findByPlaceholderText('Write notes in Markdown');

    await user.type(field, '## Parts');
    await act(() => jest.advanceTimersByTimeAsync(1000));

    expect(await screen.findByText('All changes saved')).toBeOnTheScreen();
    expect(taskApi.tasks.map(saved => saved.notes)).toEqual(['## Parts']);
    const notes = screen.getByRole('region', { name: 'Notes' });
    expect(within(notes).getByRole('heading', { name: 'Parts' })).toBeOnTheScreen();
    expect(screen.queryByPlaceholderText('Write notes in Markdown')).toBeNull();
  });

  it('opens the Notes field with the saved notes and the cursor at their end when the notes are pressed outside any text', async () => {
    const task = {
      id: 'a',
      createdAt: '2026-12-10T10:00:00.000Z',
      lastCompletedAt: null,
      status: 'ready' as const,
      priority: 'none' as const,
      notes: '- Washer',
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
        },
      ],
    };
    await openTasks(createAppClientsFake({ taskApi: new TaskApiFake([task]) }), '/tasks/a');
    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });

    expect(screen.queryByRole('button', { name: 'Edit notes' })).toBeNull();

    await user.press(await screen.findByRole('region', { name: 'Notes' }));

    const field = screen.getByPlaceholderText('Write notes in Markdown');
    expect(field).toHaveDisplayValue('- Washer');
    expect(field).toHaveProp('selection', { start: 8, end: 8 });
    expect(screen.queryByRole('region', { name: 'Notes' })).toBeNull();
  });

  it('keeps the notes of a Done task formatted when they are pressed', async () => {
    const task = {
      id: 'a',
      createdAt: '2026-12-10T10:00:00.000Z',
      lastCompletedAt: null,
      status: 'done' as const,
      priority: 'none' as const,
      notes: '- Washer',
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
        },
      ],
    };
    await openTasks(createAppClientsFake({ taskApi: new TaskApiFake([task]) }), '/tasks/a');
    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });
    const notes = await screen.findByRole('region', { name: 'Notes' });

    await user.press(notes);

    expect(within(notes).getByText('Washer')).toBeOnTheScreen();
    expect(screen.queryByPlaceholderText('Write notes in Markdown')).toBeNull();
  });
});

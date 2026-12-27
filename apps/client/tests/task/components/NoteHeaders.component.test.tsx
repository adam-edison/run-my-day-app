import { act, screen, userEvent } from '@testing-library/react-native';

import { TaskCommentApiFake } from '../../_fakes/task-comment/task-comment-api.fake';
import { TaskApiFake } from '../../_fakes/task/task-api.fake';
import { createAppClientsFake } from '../../_fixtures/app-clients.fake';
import { readNotesTexts } from '../../_fixtures/task/notes-text';
import { toOneStepTask } from '../../_fixtures/task/one-step-task';
import { openTasks } from '../../_fixtures/task/task-routes';

beforeEach(() => {
  jest.useFakeTimers();
});

afterEach(() => {
  jest.useRealTimers();
});

const taskId = '5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11';

const sinkNotes = [
  'Turn off the water first.',
  '',
  '## Parts',
  '',
  'Washer',
  '',
  '### Old part numbers',
  '',
  'WX-12',
  '',
  '## Did not work',
  '',
  'Tape around the pipe.',
].join('\n');

describe('headers in the notes and comments of a task', () => {
  it('shows only the first text and the top headers of the notes, and one header at a time when it is pressed', async () => {
    const taskApi = new TaskApiFake([
      { ...toOneStepTask(taskId, 'Fix sink', 'ready'), notes: sinkNotes },
    ]);
    await openTasks(createAppClientsFake({ taskApi }), `/tasks/${taskId}/notes`);
    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });
    await screen.findByRole('region', { name: 'Notes' });

    expect(readNotesTexts()).toEqual(['Turn off the water first.', 'Parts', 'Did not work']);
    expect(screen.getByRole('button', { name: 'Parts' })).toBeCollapsed();

    await user.press(screen.getByRole('button', { name: 'Parts' }));

    expect(screen.getByRole('button', { name: 'Parts' })).toBeExpanded();
    expect(readNotesTexts()).toEqual([
      'Turn off the water first.',
      'Parts',
      'Washer',
      'Old part numbers',
      'Did not work',
    ]);

    await user.press(screen.getByRole('button', { name: 'Old part numbers' }));
    await user.press(screen.getByRole('button', { name: 'Parts' }));
    expect(readNotesTexts()).toEqual(['Turn off the water first.', 'Parts', 'Did not work']);

    await user.press(screen.getByRole('button', { name: 'Parts' }));
    await act(() => jest.advanceTimersByTimeAsync(3000));

    expect(screen.getByText('WX-12')).toBeOnTheScreen();
    expect(screen.queryByPlaceholderText('Write notes in Markdown')).toBeNull();
    expect(taskApi.tasks.map(task => task.notes)).toEqual([sinkNotes]);
    await user.press(screen.getByRole('button', { name: 'Back to the task' }));
    expect(await screen.findByRole('button', { name: 'Undo' })).toBeDisabled();
  });

  it('expands and collapses every header of the notes, and then of the comments, with the icon of each', async () => {
    const taskApi = new TaskApiFake([
      { ...toOneStepTask(taskId, 'Fix sink', 'ready'), notes: sinkNotes },
    ]);
    const taskCommentApi = new TaskCommentApiFake([
      {
        id: '11111111-1111-4111-8111-111111111111',
        createdAt: '2026-12-03T15:00:00.000Z',
        text: '## Plumber\n\nThe valve is worn.',
      },
      {
        id: '22222222-2222-4222-8222-222222222222',
        createdAt: '2026-12-02T15:00:00.000Z',
        text: '## Store\n\nClosed on Sunday.',
      },
    ]);
    await openTasks(createAppClientsFake({ taskApi, taskCommentApi }), `/tasks/${taskId}/notes`);
    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });

    await user.press(await screen.findByRole('button', { name: 'Parts' }));
    await user.press(screen.getByRole('button', { name: 'Expand all headers of the notes' }));

    expect(screen.getByText('WX-12')).toBeOnTheScreen();
    expect(screen.getByText('Tape around the pipe.')).toBeOnTheScreen();
    expect(screen.queryByText('The valve is worn.')).toBeNull();

    await user.press(screen.getByRole('button', { name: 'Expand all headers of the comments' }));
    await user.press(screen.getByRole('button', { name: 'Collapse all headers of the notes' }));

    expect(readNotesTexts()).toEqual(['Turn off the water first.', 'Parts', 'Did not work']);
    expect(screen.getByText('The valve is worn.')).toBeOnTheScreen();
    expect(screen.getByText('Closed on Sunday.')).toBeOnTheScreen();

    await user.press(screen.getByRole('button', { name: 'Collapse all headers of the comments' }));

    expect(screen.queryByText('The valve is worn.')).toBeNull();
    expect(screen.queryByText('Closed on Sunday.')).toBeNull();
  });

  it('shows no arrow for a header with nothing under it, no icon for its notes, and opens the notes when it is pressed', async () => {
    const taskApi = new TaskApiFake([
      { ...toOneStepTask(taskId, 'Fix sink', 'ready'), notes: '## Parts' },
    ]);
    await openTasks(createAppClientsFake({ taskApi }), `/tasks/${taskId}/notes`);
    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });
    const heading = await screen.findByRole('heading', { name: 'Parts' });

    expect(screen.queryByRole('button', { name: 'Parts' })).toBeNull();
    expect(screen.queryByRole('button', { name: /all headers/ })).toBeNull();

    await user.press(heading);

    expect(screen.getByPlaceholderText('Write notes in Markdown')).toHaveDisplayValue('## Parts');
  });

  it('names the button of a header without text', async () => {
    const taskApi = new TaskApiFake([
      { ...toOneStepTask(taskId, 'Fix sink', 'ready'), notes: '##\n\nWasher' },
    ]);
    await openTasks(createAppClientsFake({ taskApi }), `/tasks/${taskId}/notes`);
    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });

    await user.press(await screen.findByRole('button', { name: 'Header without text' }));

    expect(screen.getByText('Washer')).toBeOnTheScreen();
  });

  it.each(['done', 'canceled', 'archived'] as const)(
    'expands the headers of a task that is %s, and keeps its notes closed to typing',
    async status => {
      const taskApi = new TaskApiFake([
        { ...toOneStepTask(taskId, 'Fix sink', status), notes: sinkNotes },
      ]);
      await openTasks(createAppClientsFake({ taskApi }), `/tasks/${taskId}/notes`);
      const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });

      await user.press(await screen.findByRole('button', { name: 'Did not work' }));
      expect(screen.getByText('Tape around the pipe.')).toBeOnTheScreen();

      await user.press(screen.getByRole('button', { name: 'Expand all headers of the notes' }));
      expect(screen.getByText('WX-12')).toBeOnTheScreen();
      expect(screen.queryByPlaceholderText('Write notes in Markdown')).toBeNull();
    }
  );
});

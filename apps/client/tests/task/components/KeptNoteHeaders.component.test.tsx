import { act, fireEvent, screen, userEvent } from '@testing-library/react-native';

import { TaskCommentApiFake } from '../../_fakes/task-comment/task-comment-api.fake';
import { TaskApiFake } from '../../_fakes/task/task-api.fake';
import { createAppClientsFake } from '../../_fixtures/app-clients.fake';
import { toOneStepTask } from '../../_fixtures/task/one-step-task';
import { openTasks } from '../../_fixtures/task/task-routes';

beforeEach(() => {
  jest.useFakeTimers();
});

afterEach(() => {
  jest.useRealTimers();
});

const taskId = '5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11';

describe('headers of a task that stay as they are', () => {
  it('shows a link inside a collapsed header, and keeps the header collapsed when the link is pressed', async () => {
    const notes = '## Read the [manual](https://example.com/sink)\n\nPage 12';
    const taskApi = new TaskApiFake([{ ...toOneStepTask(taskId, 'Fix sink', 'ready'), notes }]);
    await openTasks(createAppClientsFake({ taskApi }), `/tasks/${taskId}/notes`);
    const link = await screen.findByRole('link', { name: 'manual' });
    const stopPropagation = jest.fn();

    await fireEvent.press(link, { stopPropagation, preventDefault: jest.fn() });

    expect(link).toHaveProp('href', 'https://example.com/sink');
    expect(stopPropagation).toHaveBeenCalled();
    expect(screen.queryByText('Page 12')).toBeNull();
    expect(screen.queryByPlaceholderText('Write notes in Markdown')).toBeNull();
  });

  it('keeps the headers of the notes expanded when an edit that renamed a header is undone', async () => {
    const notes = '## Parts\n\nWasher\n\n## Did not work\n\nTape around the pipe.';
    const taskApi = new TaskApiFake([{ ...toOneStepTask(taskId, 'Fix sink', 'ready'), notes }]);
    await openTasks(createAppClientsFake({ taskApi }), `/tasks/${taskId}/notes`);
    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });
    await user.press(await screen.findByRole('region', { name: 'Notes' }));
    const field = screen.getByPlaceholderText('Write notes in Markdown');
    await fireEvent(field, 'focus');
    await fireEvent.changeText(field, notes.replace('## Parts', '## Tools'));
    await fireEvent(field, 'blur');
    await act(() => jest.advanceTimersByTimeAsync(3000));

    await user.press(screen.getByRole('button', { name: 'Back to the task' }));
    await user.press(await screen.findByRole('button', { name: 'Undo' }));
    await act(() => jest.advanceTimersByTimeAsync(3000));
    await user.press(screen.getByRole('button', { name: /^Notes, / }));

    expect(await screen.findByText('Tape around the pipe.')).toBeOnTheScreen();
    expect(screen.getByText('Washer')).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: 'Parts' })).toBeExpanded();
    expect(screen.queryByRole('button', { name: 'Tools' })).toBeNull();
  });

  it('keeps the header of the other comment expanded when a comment is deleted', async () => {
    const taskApi = new TaskApiFake([toOneStepTask(taskId, 'Fix sink', 'ready')]);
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
    await user.press(await screen.findByRole('button', { name: 'Plumber' }));
    await user.press(screen.getByRole('button', { name: 'Store' }));
    const [deletePlumber] = screen.getAllByRole('button', { name: 'Delete comment' });

    await user.press(deletePlumber!);
    await user.press(screen.getByRole('button', { name: 'Delete' }));
    await act(() => jest.advanceTimersByTimeAsync(3000));

    expect(screen.queryByRole('button', { name: 'Plumber' })).toBeNull();
    expect(screen.getByRole('button', { name: 'Store' })).toBeExpanded();
    expect(screen.getByText('Closed on Sunday.')).toBeOnTheScreen();
  });
});

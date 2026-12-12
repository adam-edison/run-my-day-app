import { userEvent } from '@testing-library/react-native';
import { screen } from 'expo-router/testing-library';

import { TaskApiFake } from '../../_fakes/task/task-api.fake';
import { createAppClientsFake } from '../../_fixtures/app-clients.fake';
import { openTasks } from '../../_fixtures/task/task-routes';

describe('task notes in the task editor', () => {
  it('shows the saved notes as Markdown text and saves the edited notes', async () => {
    const task = {
      id: 'a',
      createdAt: '2026-12-10T10:00:00.000Z',
      priority: 'none' as const,
      due: null,
      repeat: null,
      notes: '## Parts',
      status: 'ready' as const,
      title: 'Fix sink',
      steps: [
        {
          id: '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f',
          title: 'Fix sink',
          estimateSeconds: 300,
          status: 'ready' as const,
          timeSpentSeconds: null,
        },
      ],
    };
    const taskApi = new TaskApiFake([task]);
    await openTasks(createAppClientsFake({ taskApi }), '/tasks/a');
    const user = userEvent.setup();

    const notes = await screen.findByLabelText('Notes');
    expect(notes).toHaveDisplayValue('## Parts');
    await user.type(notes, '\n- Washer');
    await user.press(screen.getByRole('button', { name: 'Save' }));

    expect(await screen.findByRole('link', { name: 'Fix sink' })).toBeOnTheScreen();
    expect(taskApi.savedRequests.map(request => request.notes)).toEqual(['## Parts\n- Washer']);
  });

  it('shows a notes error and keeps notes with a null character without saving them', async () => {
    const task = {
      id: 'a',
      createdAt: '2026-12-10T10:00:00.000Z',
      priority: 'none' as const,
      due: null,
      repeat: null,
      notes: '',
      status: 'ready' as const,
      title: 'Fix sink',
      steps: [
        {
          id: '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f',
          title: 'Fix sink',
          estimateSeconds: 300,
          status: 'ready' as const,
          timeSpentSeconds: null,
        },
      ],
    };
    const taskApi = new TaskApiFake([task]);
    await openTasks(createAppClientsFake({ taskApi }), '/tasks/a');
    const user = userEvent.setup();

    await user.paste(await screen.findByLabelText('Notes'), 'Buy a\0washer');
    await user.press(screen.getByRole('button', { name: 'Save' }));

    expect(await screen.findByRole('alert')).toHaveTextContent(
      "The notes contain a hidden character that can't be saved. Retype the pasted text."
    );
    expect(screen.getByLabelText('Notes')).toHaveDisplayValue('Buy a\0washer');
    expect(taskApi.savedRequests).toEqual([]);
  });

  it('shows unsaved changes after the notes change', async () => {
    const task = {
      id: 'a',
      createdAt: '2026-12-10T10:00:00.000Z',
      priority: 'none' as const,
      due: null,
      repeat: null,
      notes: '',
      status: 'ready' as const,
      title: 'Fix sink',
      steps: [
        {
          id: '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f',
          title: 'Fix sink',
          estimateSeconds: 300,
          status: 'ready' as const,
          timeSpentSeconds: null,
        },
      ],
    };
    const taskApi = new TaskApiFake([task]);
    await openTasks(createAppClientsFake({ taskApi }), '/tasks/a');
    const user = userEvent.setup();

    await user.type(await screen.findByLabelText('Notes'), 'Buy a washer');

    expect(screen.getByText('Unsaved changes')).toBeOnTheScreen();
  });
});

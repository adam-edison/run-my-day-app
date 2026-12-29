import { userEvent, waitFor } from '@testing-library/react-native';
import { screen } from 'expo-router/testing-library';

import { TaskApiFake } from '../../_fakes/task/task-api.fake';
import { createAppClientsFake } from '../../_fixtures/app-clients.fake';
import { chooseInEditorMenu, openEditorMenu } from '../../_fixtures/form/editor-menu';
import { getOnlyHostElement } from '../../_fixtures/host-element';
import { toOneStepTask } from '../../_fixtures/task/one-step-task';
import { openTasks } from '../../_fixtures/task/task-routes';

describe('archiving a task in the task editor', () => {
  it('keeps the task on Cancel, archives it when confirmed with the editor still open, and undoes the archive', async () => {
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
      title: 'Pay rent',
      groups: [],
      steps: [
        {
          id: '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f',
          title: 'Transfer money',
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
    const taskApi = new TaskApiFake([task]);
    await openTasks(createAppClientsFake({ taskApi }), '/tasks/a');
    const user = userEvent.setup();

    await screen.findByDisplayValue('Pay rent');
    await chooseInEditorMenu(user, 'Archive task');

    expect(screen.getByText('Archive this task?')).toBeOnTheScreen();

    await user.press(screen.getByRole('button', { name: 'Cancel' }));

    expect(screen.queryByText('Archive this task?')).toBeNull();
    expect(taskApi.tasks.map(saved => saved.status)).toEqual(['ready']);

    await chooseInEditorMenu(user, 'Archive task');
    await user.press(getOnlyHostElement(node => node.props.tabIndex === -1));

    expect(screen.queryByText('Archive this task?')).toBeNull();
    expect(taskApi.tasks.map(saved => saved.status)).toEqual(['ready']);

    await chooseInEditorMenu(user, 'Archive task');
    await user.press(screen.getByRole('button', { name: 'Archive' }));

    expect(await screen.findByRole('button', { name: 'Status, Archived' })).toBeOnTheScreen();
    expect(screen.queryByText('Archive this task?')).toBeNull();
    expect(await screen.findByText('Archived, read-only')).toBeOnTheScreen();
    await waitFor(() => expect(taskApi.tasks.map(saved => saved.status)).toEqual(['archived']));
    await openEditorMenu(user);
    expect(screen.queryByRole('menuitem', { name: 'Archive task' })).toBeNull();
    await user.press(screen.getByRole('button', { name: 'Undo' }));

    expect(await screen.findByRole('button', { name: 'Status, Ready' })).toBeOnTheScreen();
    expect(await screen.findByText('All changes saved')).toBeOnTheScreen();
    expect(taskApi.tasks.map(saved => saved.status)).toEqual(['ready']);
  });

  it('keeps the priority, the due date, and the repeat of the archived task', async () => {
    const due = { date: '2026-12-18', time: '17:00', isOptional: false };
    const repeat = {
      type: 'dueDates' as const,
      ifMissed: 'oweAll' as const,
      rule: { frequency: 'weekly' as const, interval: 1, days: ['friday' as const] },
      ends: { type: 'never' as const },
    };
    const task = {
      ...toOneStepTask('5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11', 'Renew passport', 'started'),
      priority: 'high' as const,
      due,
      repeat,
    };
    const taskApi = new TaskApiFake([task]);
    await openTasks(createAppClientsFake({ taskApi }), `/tasks/${task.id}`);
    const user = userEvent.setup();

    await chooseInEditorMenu(user, 'Archive task');
    await user.press(await screen.findByRole('button', { name: 'Archive' }));

    await screen.findByText('Archived, read-only');
    await waitFor(() =>
      expect(taskApi.tasks).toMatchObject([
        { title: 'Renew passport', status: 'archived', priority: 'high', due, repeat },
      ])
    );
  });
});

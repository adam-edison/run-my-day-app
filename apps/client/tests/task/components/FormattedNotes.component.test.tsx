import { userEvent } from '@testing-library/react-native';
import { screen, within } from 'expo-router/testing-library';
import { Linking } from 'react-native';

import { TaskApiFake } from '../../_fakes/task/task-api.fake';
import { createAppClientsFake } from '../../_fixtures/app-clients.fake';
import { openTasks } from '../../_fixtures/task/task-routes';

describe('formatted task notes', () => {
  it('shows a heading, a list, a link, and a collapsible section as formatted text', async () => {
    const notes = [
      '## Parts',
      '',
      '- Washer',
      '- [Install video](https://example.com/faucet)',
      '',
      '<details>',
      '<summary>Did not work last time</summary>',
      '',
      'Tape around the pipe',
      '</details>',
    ].join('\n');
    const task = {
      id: 'a',
      createdAt: '2026-12-10T10:00:00.000Z',
      priority: 'none' as const,
      due: null,
      repeat: null,
      notes,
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
    const openUrl = jest.spyOn(Linking, 'openURL').mockResolvedValue();
    await openTasks(createAppClientsFake({ taskApi: new TaskApiFake([task]) }), '/tasks/a');
    const user = userEvent.setup();

    const formatted = await screen.findByLabelText('Formatted notes');
    expect(within(formatted).getByRole('heading', { name: 'Parts' })).toBeOnTheScreen();
    expect(within(formatted).getAllByText('•', { includeHiddenElements: true })).toHaveLength(2);
    expect(within(formatted).getByText('Washer')).toBeOnTheScreen();
    expect(within(formatted).queryByText('Tape around the pipe')).toBeNull();

    await user.press(within(formatted).getByRole('link', { name: 'Install video' }));
    await user.press(within(formatted).getByRole('button', { name: 'Did not work last time' }));

    expect(openUrl).toHaveBeenCalledWith('https://example.com/faucet');
    expect(within(formatted).getByText('Tape around the pipe')).toBeOnTheScreen();
    expect(
      within(formatted).getByRole('button', { name: 'Did not work last time', expanded: true })
    ).toBeOnTheScreen();
    openUrl.mockRestore();
  });

  it('shows a script element in the notes as plain text that does not run', async () => {
    const notes = '<script>globalThis.notesScriptRan = true</script>';
    const task = {
      id: 'a',
      createdAt: '2026-12-10T10:00:00.000Z',
      priority: 'none' as const,
      due: null,
      repeat: null,
      notes,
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
    await openTasks(createAppClientsFake({ taskApi: new TaskApiFake([task]) }), '/tasks/a');

    const formatted = await screen.findByLabelText('Formatted notes');

    expect(within(formatted).getByText(notes)).toBeOnTheScreen();
    expect(globalThis).not.toHaveProperty('notesScriptRan');
  });

  it('shows no formatted notes when the notes are empty', async () => {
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
    await openTasks(createAppClientsFake({ taskApi: new TaskApiFake([task]) }), '/tasks/a');

    expect(await screen.findByLabelText('Notes')).toBeOnTheScreen();
    expect(screen.queryByLabelText('Formatted notes')).toBeNull();
  });
});

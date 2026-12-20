import { userEvent } from '@testing-library/react-native';
import { screen, within } from 'expo-router/testing-library';

import { ClockClientFake } from '../../_fakes/clock/clock-client.fake';
import { HistoryApiFake } from '../../_fakes/history/history-api.fake';
import { createAppClientsFake } from '../../_fixtures/app-clients.fake';
import { openTasks } from '../../_fixtures/task/task-routes';

describe('History entry dialog', () => {
  it('opens a task edit row to the old and new title and notes, and closes with its X', async () => {
    const historyApi = new HistoryApiFake([
      {
        id: '4d6f8a0b-3e5a-4c7d-9e1f-2a3b4c5d6e7f',
        occurredAt: '2026-12-18T14:00:00.000Z',
        itemType: 'task',
        itemId: '5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11',
        eventType: 'edited',
        changes: {
          title: { old: 'Pay rent', new: 'Pay December rent' },
          notes: { old: '', new: 'Transfer from checking.' },
        },
      },
    ]);
    const clock = new ClockClientFake(new Date('2026-12-18T15:00:00.000Z'));
    await openTasks(createAppClientsFake({ historyApi, clock }), '/history');
    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });

    await user.press(
      await screen.findByRole('button', { name: '09:00, Pay December rent, Edited, Task' })
    );

    const dialog = screen.getByLabelText('Pay December rent');
    const title = within(dialog).getByLabelText('Title');
    const notes = within(dialog).getByLabelText('Notes');
    expect(
      within(dialog).getByText('Task · Edited · Today · Fri 18 Dec · 09:00')
    ).toBeOnTheScreen();
    expect(within(title).getByText('Pay rent')).toBeOnTheScreen();
    expect(within(title).getByText('Pay December rent')).toBeOnTheScreen();
    expect(within(notes).getByText('No notes')).toBeOnTheScreen();
    expect(within(notes).getByText('Transfer from checking.')).toBeOnTheScreen();

    await user.press(within(dialog).getByRole('button', { name: 'Close' }));

    expect(screen.queryByLabelText('Pay December rent')).not.toBeOnTheScreen();
  });

  it('opens a task added row to its steps, numbered, with each length and loop count', async () => {
    const historyApi = new HistoryApiFake([
      {
        id: '3c5e7a9b-2d4f-4b6c-8d0e-1f2a3b4c5d6e',
        occurredAt: '2026-12-18T13:15:00.000Z',
        itemType: 'task',
        itemId: '5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11',
        eventType: 'added',
        changes: {
          title: { old: null, new: 'Clean kitchen' },
          steps: {
            old: null,
            new: [
              {
                id: '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f',
                title: 'Wash dishes',
                estimateSeconds: 600,
                loopCount: 1,
                waitForDone: false,
              },
              {
                id: '6e8a0c2d-4f6b-4d8e-a0b1-c2d3e4f5a6b7',
                title: 'Mop floor',
                estimateSeconds: 300,
                loopCount: 2,
                waitForDone: false,
              },
            ],
          },
        },
      },
    ]);
    const clock = new ClockClientFake(new Date('2026-12-18T15:00:00.000Z'));
    await openTasks(createAppClientsFake({ historyApi, clock }), '/history');
    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });

    await user.press(
      await screen.findByRole('button', { name: '08:15, Clean kitchen, Added, Task' })
    );

    const steps = within(screen.getByLabelText('Clean kitchen')).getByLabelText('Steps');
    expect(
      within(steps)
        .getAllByRole('listitem')
        .map(item => item.props.children)
    ).toEqual(['1. Wash dishes · 10 min', '2. Mop floor · 5 min × 2']);
    expect(within(steps).queryByText('Before')).not.toBeOnTheScreen();
  });
});

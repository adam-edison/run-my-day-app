import { screen, userEvent } from '@testing-library/react-native';

import { ClockClientFake } from '../../_fakes/clock/clock-client.fake';
import { HistoryApiFake } from '../../_fakes/history/history-api.fake';
import { createAppClientsFake } from '../../_fixtures/app-clients.fake';
import { openTasks } from '../../_fixtures/task/task-routes';

describe('the blocks in History', () => {
  it('shows only the starts and ends of blocks after you choose Blocks', async () => {
    const user = userEvent.setup();
    const blockId = '1f2e3d4c-5b6a-4978-8a9b-0c1d2e3f4a5b';
    const runId = '9d1e2f3a-4b5c-4d6e-8f7a-0b1c2d3e4f5a';
    const historyApi = new HistoryApiFake([
      {
        id: '3c5e7a9b-2d4f-4b6c-8d0e-1f2a3b4c5d6e',
        occurredAt: '2026-12-18T07:00:00.000Z',
        itemType: 'block',
        itemId: blockId,
        eventType: 'runStarted',
        changes: { runId, blockName: 'Morning' },
      },
      {
        id: '4d6f8a0b-3e5a-4c7d-9e1f-2a3b4c5d6e7f',
        occurredAt: '2026-12-18T07:01:00.000Z',
        itemType: 'routine',
        itemId: '2a3b4c5d-6e7f-4a8b-9c0d-1e2f3a4b5c6d',
        eventType: 'runStarted',
        changes: { runId: '0b1c2d3e-4f5a-4b6c-8d7e-9f0a1b2c3d4e', routineName: 'Get up' },
      },
      {
        id: '8a2d3e4f-5c6b-4d7e-9fa0-1b2c3d4e5f60',
        occurredAt: '2026-12-18T08:00:00.000Z',
        itemType: 'block',
        itemId: blockId,
        eventType: 'runEnded',
        changes: { runId, blockName: 'Morning' },
      },
    ]);
    const clock = new ClockClientFake(new Date('2026-12-18T15:00:00.000Z'));
    await openTasks(createAppClientsFake({ historyApi, clock }), '/history');
    expect(await screen.findByText('Get up')).toBeOnTheScreen();

    await user.press(screen.getByRole('button', { name: 'Blocks' }));

    expect(screen.getAllByText('Morning')).toHaveLength(2);
    expect(screen.getByText('Started')).toBeOnTheScreen();
    expect(screen.getByText('Ended')).toBeOnTheScreen();
    expect(screen.queryByText('Get up')).not.toBeOnTheScreen();
  });
});

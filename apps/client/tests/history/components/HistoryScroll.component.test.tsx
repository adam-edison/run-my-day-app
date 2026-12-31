import { userEvent } from '@testing-library/react-native';
import { screen } from 'expo-router/testing-library';
import { FlatList } from 'react-native';

import { ClockClientFake } from '../../_fakes/clock/clock-client.fake';
import { HistoryApiFake } from '../../_fakes/history/history-api.fake';
import { createAppClientsFake } from '../../_fixtures/app-clients.fake';
import { toTaskAdded } from '../../_fixtures/history/task-events';
import { openTasks } from '../../_fixtures/task/task-routes';

describe('the scroll position of History', () => {
  it('scrolls the list to its top after another date range and after a search', async () => {
    const historyApi = new HistoryApiFake([toTaskAdded('Pay rent', '2026-12-18T14:00:00.000Z')]);
    const clock = new ClockClientFake(new Date('2026-12-18T15:00:00.000Z'));
    const scrollToOffset = jest.spyOn(FlatList.prototype, 'scrollToOffset');
    await openTasks(createAppClientsFake({ historyApi, clock }), '/history');
    const user = userEvent.setup();
    await screen.findByText('Pay rent');
    expect(scrollToOffset).not.toHaveBeenCalled();

    await user.press(screen.getByRole('button', { name: /^Date range, / }));
    await user.press(screen.getByRole('menuitem', { name: 'Today' }));
    expect(scrollToOffset.mock.calls).toEqual([[{ offset: 0, animated: false }]]);

    await user.press(screen.getByRole('button', { name: 'Search history' }));
    await user.type(screen.getByLabelText('Search history'), 'p');
    expect(scrollToOffset).toHaveBeenCalledTimes(2);
    expect(scrollToOffset).toHaveBeenLastCalledWith({ offset: 0, animated: false });
    scrollToOffset.mockRestore();
  });
});

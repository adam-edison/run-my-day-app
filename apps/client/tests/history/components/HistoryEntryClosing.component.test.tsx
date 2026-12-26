import { fireEvent, userEvent } from '@testing-library/react-native';
import { screen, within } from 'expo-router/testing-library';

import { ClockClientFake } from '../../_fakes/clock/clock-client.fake';
import { HistoryApiFake } from '../../_fakes/history/history-api.fake';
import { createAppClientsFake } from '../../_fixtures/app-clients.fake';
import { toTaskAdded } from '../../_fixtures/history/task-events';
import { getOnlyHostElement } from '../../_fixtures/host-element';
import { openTasks } from '../../_fixtures/task/task-routes';

describe('closing the details of a History entry', () => {
  it('closes with a close request, such as Escape, and with a press outside', async () => {
    const historyApi = new HistoryApiFake([toTaskAdded('Pay rent', '2026-12-18T14:00:00.000Z')]);
    const clock = new ClockClientFake(new Date('2026-12-18T15:00:00.000Z'));
    await openTasks(createAppClientsFake({ historyApi, clock }), '/history');
    const user = userEvent.setup();
    const row = await screen.findByRole('button', { name: '09:00, Pay rent, Added, Task' });

    await user.press(row);
    const details = within(screen.getByLabelText('Pay rent'));
    expect(details.getByText('Task, Today, Fri, Dec 18, 09:00')).toBeOnTheScreen();
    const modal = getOnlyHostElement(node => typeof node.props.onRequestClose === 'function');
    await fireEvent(modal, 'requestClose');
    expect(screen.queryByLabelText('Pay rent')).toBeNull();

    await user.press(row);
    expect(screen.getByLabelText('Pay rent')).toBeOnTheScreen();
    await fireEvent.press(getOnlyHostElement(node => node.props.tabIndex === -1));
    expect(screen.queryByLabelText('Pay rent')).toBeNull();
  });
});

describe('the date range menu of History', () => {
  it('lists Today, Last 7 days, Last 30 days, and All time', async () => {
    const historyApi = new HistoryApiFake([toTaskAdded('Pay rent', '2026-12-18T14:00:00.000Z')]);
    const clock = new ClockClientFake(new Date('2026-12-18T15:00:00.000Z'));
    await openTasks(createAppClientsFake({ historyApi, clock }), '/history');
    const user = userEvent.setup();

    await user.press(await screen.findByRole('button', { name: 'Date range, Last 7 days' }));

    const ranges = ['Today', 'Last 7 days', 'Last 30 days', 'All time'];
    expect(screen.getAllByRole('menuitem')).toHaveLength(ranges.length);
    ranges.forEach((range, index) => {
      expect(screen.getAllByRole('menuitem')[index]).toHaveAccessibleName(range);
    });
  });
});

import { act, userEvent, within } from '@testing-library/react-native';
import { screen } from 'expo-router/testing-library';
import type { ActivityEvent } from '@run-my-day/core/activity-log';

import { SessionFake } from '../../_fakes/authentication/session.fake';
import { ClockClientFake } from '../../_fakes/clock/clock-client.fake';
import { ConnectionEventsFake } from '../../_fakes/connection/connection-events.fake';
import { HistoryApiFake } from '../../_fakes/history/history-api.fake';
import { createAppClientsFake } from '../../_fixtures/app-clients.fake';
import { openSignedInScreens } from '../../_fixtures/authentication/app-routes';
import { toTaskAdded, toTaskRenamed } from '../../_fixtures/history/task-events';
import { pressEscape, showPageAgain, withWebDocument } from '../../_fixtures/web-platform';

describe('History when it loads again', () => {
  it('loads after a failed load when Try again is pressed', async () => {
    const historyApi = new HistoryApiFake([toTaskAdded('Pay rent', '2026-12-18T14:00:00.000Z')]);
    const clock = new ClockClientFake(new Date('2026-12-18T15:00:00.000Z'));
    const load = jest.spyOn(historyApi, 'listActivityLog');
    load.mockRejectedValue(new Error('Offline'));
    const session = new SessionFake('signed-in');
    await openSignedInScreens(createAppClientsFake({ historyApi, session, clock }), '/history');
    await screen.findByText('Your history could not be loaded.');
    load.mockRestore();

    await userEvent.setup().press(screen.getByRole('button', { name: 'Try again' }));

    expect(await screen.findByRole('button', { name: /Pay rent, Added/ })).toBeOnTheScreen();
    expect(screen.queryByText('Your history could not be loaded.')).not.toBeOnTheScreen();
  });

  it('keeps the rows while they load again', async () => {
    const historyApi = new HistoryApiFake([toTaskAdded('Pay rent', '2026-12-18T14:00:00.000Z')]);
    const clock = new ClockClientFake(new Date('2026-12-18T15:00:00.000Z'));
    const session = new SessionFake('signed-in');
    const user = userEvent.setup();
    await openSignedInScreens(createAppClientsFake({ historyApi, session, clock }), '/history');
    await screen.findByRole('button', { name: /Pay rent, Added/ });
    await user.press(screen.getByRole('tab', { name: 'Plan' }));
    const answer = Promise.withResolvers<ActivityEvent[]>();
    jest.spyOn(historyApi, 'listActivityLog').mockReturnValue(answer.promise);

    await user.press(screen.getByRole('tab', { name: 'Progress' }));

    expect(await screen.findByRole('button', { name: /Pay rent, Added/ })).toBeOnTheScreen();
    expect(screen.queryByRole('button', { name: /Call the bank/ })).not.toBeOnTheScreen();
    expect(screen.queryByText('Loading your history…')).not.toBeOnTheScreen();

    await act(async () =>
      answer.resolve([
        toTaskAdded('Pay rent', '2026-12-18T14:00:00.000Z'),
        toTaskAdded('Call the bank', '2026-12-18T14:45:00.000Z'),
      ])
    );

    expect(screen.getByRole('button', { name: /Pay rent, Added/ })).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: /Call the bank, Added/ })).toBeOnTheScreen();
  });

  it('shows a finished step when the server has it, while the page stays open', async () => {
    const historyApi = new HistoryApiFake([toTaskAdded('Pay rent', '2026-12-18T14:00:00.000Z')]);
    const clock = new ClockClientFake(new Date('2026-12-18T15:00:00.000Z'));
    const clients = createAppClientsFake({
      historyApi,
      session: new SessionFake('signed-in'),
      clock,
    });
    await openSignedInScreens(clients, '/history');
    await screen.findByRole('button', { name: /Pay rent, Added/ });
    jest
      .spyOn(historyApi, 'listActivityLog')
      .mockResolvedValue([toTaskAdded('Call the bank', '2026-12-18T14:45:00.000Z')]);

    await act(async () => clients.deviceData.notify('changeSent'));

    expect(await screen.findByRole('button', { name: /Call the bank, Added/ })).toBeOnTheScreen();
  });

  it('loads by itself when the connection returns after a failed load', async () => {
    const historyApi = new HistoryApiFake([toTaskAdded('Pay rent', '2026-12-18T14:00:00.000Z')]);
    const clock = new ClockClientFake(new Date('2026-12-18T15:00:00.000Z'));
    const load = jest.spyOn(historyApi, 'listActivityLog');
    load.mockRejectedValue(new Error('Offline'));
    const session = new SessionFake('signed-in');
    const connectionEvents = new ConnectionEventsFake(false);
    const clients = createAppClientsFake({ historyApi, session, connectionEvents, clock });
    jest.spyOn(clients.syncApis.syncServer, 'refresh').mockImplementation(async () => {
      clients.deviceData.notify('copyReplaced');
      return 'replaced';
    });
    await openSignedInScreens(clients, '/history');
    await screen.findByText('Your history could not be loaded.');
    load.mockRestore();

    await act(async () => connectionEvents.change(true));

    expect(await screen.findByRole('button', { name: /Pay rent, Added/ })).toBeOnTheScreen();
  });

  it('shows no row of the last account while the history of a new account loads', async () => {
    const historyApi = new HistoryApiFake([toTaskAdded('Pay rent', '2026-12-18T14:00:00.000Z')]);
    const clock = new ClockClientFake(new Date('2026-12-18T15:00:00.000Z'));
    const session = new SessionFake('signed-in');
    await openSignedInScreens(createAppClientsFake({ historyApi, session, clock }), '/history');
    await screen.findByRole('button', { name: /Pay rent, Added/ });
    await act(async () => session.publish('signed-out'));
    const answer = Promise.withResolvers<ActivityEvent[]>();
    jest.spyOn(historyApi, 'listActivityLog').mockReturnValue(answer.promise);

    await act(async () => session.publish('signed-in', 'grace'));
    await userEvent.setup().press(await screen.findByRole('tab', { name: 'Progress' }));

    expect(await screen.findByText('Loading your history…')).toBeOnTheScreen();
    expect(screen.queryByText('Pay rent')).not.toBeOnTheScreen();

    await act(async () => answer.resolve([]));

    expect(screen.getByText('Nothing has happened yet.')).toBeOnTheScreen();
  });

  it('shows a rename made elsewhere when the page is shown again, behind the open details', async () => {
    await withWebDocument(async () => {
      const historyApi = new HistoryApiFake([toTaskAdded('Pay rent', '2026-12-18T14:00:00.000Z')]);
      const clock = new ClockClientFake(new Date('2026-12-18T15:00:00.000Z'));
      const session = new SessionFake('signed-in');
      await openSignedInScreens(createAppClientsFake({ historyApi, session, clock }), '/history');
      const added = await screen.findByRole('button', { name: '09:00, Pay rent, Added, Task' });
      await userEvent.setup().press(added);
      jest
        .spyOn(historyApi, 'listActivityLog')
        .mockResolvedValue([
          toTaskAdded('Pay rent', '2026-12-18T14:00:00.000Z'),
          toTaskRenamed({ from: 'Pay rent', to: 'Pay December rent' }, '2026-12-18T14:30:00.000Z'),
        ]);

      await showPageAgain();

      const details = screen.getByLabelText('Pay rent');
      expect(within(details).getByRole('button', { name: 'Close' })).toBeOnTheScreen();

      await pressEscape();

      expect(screen.queryByLabelText('Pay rent')).not.toBeOnTheScreen();
      const rows = screen.getAllByRole('button', { name: /, Task$/ });
      expect(rows).toHaveLength(2);
      expect(rows[0]).toHaveAccessibleName('09:30, Pay December rent, Edited, Task');
      expect(rows[1]).toHaveAccessibleName('09:00, Pay rent, Added, Task');
    });
  });

  it('keeps the details open when a load fails behind them, and closed after the next load', async () => {
    await withWebDocument(async () => {
      const historyApi = new HistoryApiFake([toTaskAdded('Pay rent', '2026-12-18T14:00:00.000Z')]);
      const clock = new ClockClientFake(new Date('2026-12-18T15:00:00.000Z'));
      const session = new SessionFake('signed-in');
      await openSignedInScreens(createAppClientsFake({ historyApi, session, clock }), '/history');
      const added = await screen.findByRole('button', { name: '09:00, Pay rent, Added, Task' });
      await userEvent.setup().press(added);
      jest.spyOn(historyApi, 'listActivityLog').mockRejectedValueOnce(new Error('Offline'));

      await showPageAgain();

      expect(screen.getByLabelText('Pay rent')).toBeOnTheScreen();
      expect(screen.getByText('Your history could not be loaded.')).toBeOnTheScreen();

      await pressEscape();
      await showPageAgain();

      expect(screen.getByRole('button', { name: /Pay rent, Added/ })).toBeOnTheScreen();
      expect(screen.queryByLabelText('Pay rent')).not.toBeOnTheScreen();
    });
  });
});

import { act, userEvent, within } from '@testing-library/react-native';
import { screen } from 'expo-router/testing-library';

import { SessionFake } from '../../_fakes/authentication/session.fake';
import { ConnectionEventsFake } from '../../_fakes/connection/connection-events.fake';
import { HealthApiFake } from '../../_fakes/health/health-api.fake';
import { UnendingHealthApiFake } from '../../_fakes/health/unending-health-api.fake';
import { TaskApiFake } from '../../_fakes/task/task-api.fake';
import { createAppClientsFake } from '../../_fixtures/app-clients.fake';
import { openSignedInScreens } from '../../_fixtures/authentication/app-routes';
import { toTask } from '../../_fixtures/routine/routine-editor';

beforeEach(() => {
  jest.useFakeTimers();
});

afterEach(() => {
  jest.useRealTimers();
});

describe('connection badge', () => {
  it('shows Connecting… before the health check answers', async () => {
    const session = new SessionFake('signed-in');
    const healthApi = new UnendingHealthApiFake();
    await openSignedInScreens(createAppClientsFake({ session, healthApi }), '/tasks');

    expect(await screen.findByText('Connecting…')).toBeOnTheScreen();
  });

  it('shows nothing once the health check passes and 1 second is over', async () => {
    const session = new SessionFake('signed-in');
    await openSignedInScreens(createAppClientsFake({ session }), '/tasks');
    await screen.findByText('Connecting…');

    await act(async () => jest.advanceTimersByTime(1_000));

    expect(screen.queryByText('Connecting…')).toBeNull();
    expect(screen.queryByText('Offline')).toBeNull();
  });

  it('shows the Offline badge with the unseen dot when the network drops', async () => {
    const session = new SessionFake('signed-in');
    const connectionEvents = new ConnectionEventsFake();
    await openSignedInScreens(createAppClientsFake({ session, connectionEvents }), '/tasks');
    await screen.findByText('Connecting…');

    await act(async () => connectionEvents.change(false));

    expect(screen.getByRole('button', { name: /^Offline/ })).toBeOnTheScreen();
    expect(screen.getByLabelText('New offline reason')).toBeOnTheScreen();
  });

  it('lists the reason and hides the dot when the badge is pressed', async () => {
    const session = new SessionFake('signed-in');
    const connectionEvents = new ConnectionEventsFake(false);
    const healthApi = new HealthApiFake({ type: 'unreachable' });
    const clients = createAppClientsFake({ session, connectionEvents, healthApi });
    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });
    await openSignedInScreens(clients, '/tasks');

    await user.press(await screen.findByRole('button', { name: /^Offline/ }));

    const reasons = screen.getByLabelText('Offline');
    const lines = within(reasons).getAllByRole('listitem');
    expect(lines.map(line => line.props.children)).toEqual([
      'This device lost the network connection.',
    ]);
    expect(screen.queryByLabelText('New offline reason')).toBeNull();
  });

  it('closes the reasons and the badge when the network returns', async () => {
    const session = new SessionFake('signed-in');
    const connectionEvents = new ConnectionEventsFake(false);
    const clients = createAppClientsFake({ session, connectionEvents });
    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });
    await openSignedInScreens(clients, '/tasks');
    await user.press(await screen.findByRole('button', { name: /^Offline/ }));

    await act(async () => connectionEvents.change(true));
    await act(async () => jest.advanceTimersByTime(1_000));

    expect(screen.queryByLabelText('Offline')).toBeNull();
    expect(screen.queryByText('Offline')).toBeNull();
  });

  it.each([
    { page: 'the task editor', address: '/tasks/bank' },
    { page: 'History', address: '/history' },
    { page: 'Settings', address: '/settings' },
  ])('shows the badge on $page when the network drops', async ({ address }) => {
    const session = new SessionFake('signed-in');
    const connectionEvents = new ConnectionEventsFake();
    const taskApi = new TaskApiFake([toTask('bank', 'Call the bank', [5])]);
    const clients = createAppClientsFake({ session, connectionEvents, taskApi });
    await openSignedInScreens(clients, address);
    await screen.findByText('Connecting…');

    await act(async () => connectionEvents.change(false));

    expect(screen.getByRole('button', { name: /^Offline/ })).toBeOnTheScreen();
  });

  it('shows no badge on the sign-in page when the network drops', async () => {
    const session = new SessionFake('signed-out');
    const connectionEvents = new ConnectionEventsFake();
    await openSignedInScreens(createAppClientsFake({ session, connectionEvents }), '/sign-in');
    await screen.findByRole('heading', { name: 'Sign in' });

    await act(async () => connectionEvents.change(false));

    expect(screen.queryByText('Offline')).toBeNull();
    expect(screen.queryByText('Connecting…')).toBeNull();
  });
});

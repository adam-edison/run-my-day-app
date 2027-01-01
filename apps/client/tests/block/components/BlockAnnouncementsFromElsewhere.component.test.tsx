import { act, screen, userEvent } from '@testing-library/react-native';

import { DeviceServerFake } from '../../_fakes/device-data/device-server.fake';
import { openSignedInScreens } from '../../_fixtures/authentication/app-routes';
import { toBlock } from '../../_fixtures/block/block-pages';
import { createDeviceAppClients } from '../../_fixtures/device-data/device-app-clients';
import { openDeviceDatabase } from '../../_fixtures/device-data/device-database';

const morningId = '5a4b3c2d-1e0f-4a9b-8c7d-6e5f4a3b2c1d';

beforeEach(() => {
  jest.useFakeTimers();
});

afterEach(() => {
  jest.useRealTimers();
});

describe('the open announcements page of a block that changes elsewhere', () => {
  it('shows the new name, switch, and warning length from another device', async () => {
    const server = new DeviceServerFake({ blocks: [toBlock('Morning', { id: morningId })] });
    const clients = createDeviceAppClients(await openDeviceDatabase(), server);
    await openSignedInScreens(clients, `/blocks/${morningId}/announcements`);
    await screen.findByRole('switch', { name: 'When it ends' });
    const change = { name: 'Dawn', announcesEnd: false, warningSeconds: 120 };
    await server.blockApi.saveBlock({ id: morningId, ...change });

    await act(async () => server.changeStream.sendSignal({ type: 'changed', area: 'copy' }));
    await act(() => jest.advanceTimersByTimeAsync(2000));

    expect(screen.getByText('"Dawn ends in 2 minutes"')).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: 'How long before, 2 min' })).toBeOnTheScreen();
    expect(screen.getByRole('switch', { name: 'When it ends' })).not.toBeChecked();
  });

  it('locks the switches when another device archives the block', async () => {
    const server = new DeviceServerFake({ blocks: [toBlock('Morning', { id: morningId })] });
    const clients = createDeviceAppClients(await openDeviceDatabase(), server);
    await openSignedInScreens(clients, `/blocks/${morningId}/announcements`);
    await screen.findByRole('switch', { name: 'When it ends' });
    await server.blockApi.archiveBlock({ id: morningId });

    await act(async () => server.changeStream.sendSignal({ type: 'changed', area: 'copy' }));
    await act(() => jest.advanceTimersByTimeAsync(2000));

    expect(screen.getByRole('switch', { name: 'When it ends' })).toBeDisabled();
  });

  it('says that the server refused a switch that you turned off', async () => {
    const user = userEvent.setup();
    const server = new DeviceServerFake({ blocks: [toBlock('Morning', { id: morningId })] });
    const clients = createDeviceAppClients(await openDeviceDatabase(), server);
    await openSignedInScreens(clients, `/blocks/${morningId}/announcements`);
    server.refuse('saveBlock', 'invalidBlock');

    await user.press(await screen.findByRole('switch', { name: 'When it ends' }));
    await act(() => jest.advanceTimersByTimeAsync(5000));

    expect(
      screen.getByText('The server rejected this change. Edit the block to save again.')
    ).toBeOnTheScreen();
  });
});

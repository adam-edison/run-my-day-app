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

describe('a block that two devices change', () => {
  it('shows the new name and buffer from another device on its open page', async () => {
    const server = new DeviceServerFake({ blocks: [toBlock('Morning', { id: morningId })] });
    const clients = createDeviceAppClients(await openDeviceDatabase(), server);
    await openSignedInScreens(clients, `/blocks/${morningId}`);
    const name = await screen.findByLabelText('Name');
    await server.blockApi.saveBlock({ id: morningId, name: 'Dawn', bufferMinutes: 10 });

    await act(async () => server.changeStream.sendSignal({ type: 'changed', area: 'copy' }));
    await act(() => jest.advanceTimersByTimeAsync(2000));

    expect(name).toHaveDisplayValue('Dawn');
    expect(screen.getByText('Events named "Dawn"')).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: 'Buffer, 10 min' })).toBeOnTheScreen();
  });

  it('says that the name is taken when the server refuses the new name', async () => {
    const user = userEvent.setup();
    const server = new DeviceServerFake({ blocks: [toBlock('Morning', { id: morningId })] });
    const clients = createDeviceAppClients(await openDeviceDatabase(), server);
    await openSignedInScreens(clients, `/blocks/${morningId}`);
    const name = await screen.findByLabelText('Name');
    server.refuse('saveBlock', 'nameTaken');

    await user.clear(name);
    await user.type(name, 'Evening');
    await act(() => jest.advanceTimersByTimeAsync(5000));

    expect(screen.getByText('You already have a block with this name.')).toBeOnTheScreen();
    expect(name).toHaveDisplayValue('Evening');
  });
});

import { act, screen, userEvent } from '@testing-library/react-native';

import { DeviceServerFake } from '../../_fakes/device-data/device-server.fake';
import { watchAppState } from '../../_fixtures/app-state';
import { openSignedInScreens } from '../../_fixtures/authentication/app-routes';
import { createDeviceAppClients } from '../../_fixtures/device-data/device-app-clients';
import { openDeviceDatabase } from '../../_fixtures/device-data/device-database';
import { readHighlightedRows } from '../../_fixtures/highlighted-rows';
import { changeOnOtherDevice } from '../../_fixtures/routine-run/tabata-run';
import { addTask } from '../../_fixtures/task/added-task';

beforeEach(() => {
  jest.useFakeTimers();
});

afterEach(() => {
  jest.useRealTimers();
});

describe('a new item on a device that syncs with the server', () => {
  it('shows a block in its list when you add it without a network', async () => {
    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });
    const server = new DeviceServerFake({});
    await openSignedInScreens(
      createDeviceAppClients(await openDeviceDatabase(), server),
      '/history'
    );
    await act(() => jest.advanceTimersByTimeAsync(1000));
    await act(async () => server.connectionEvents.change(false));

    await user.press(screen.getByRole('button', { name: 'Add' }));
    await user.press(screen.getByRole('tab', { name: 'Block' }));
    await user.type(screen.getByLabelText('Block name'), 'Lunch break', { submitEditing: true });
    await screen.findByText('Added "Lunch break".');
    await user.press(screen.getByRole('button', { name: 'Close' }));
    await act(() => jest.advanceTimersByTimeAsync(500));

    expect(screen).toHavePathname('/blocks');
    expect(readHighlightedRows('Blocks')).toEqual(['Lunch break']);
  });

  it('takes a highlighted task off the list when another device archives it', async () => {
    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });
    const changeAppState = watchAppState();
    const server = new DeviceServerFake({});
    await openSignedInScreens(createDeviceAppClients(await openDeviceDatabase(), server), '/tasks');
    await addTask(user, 'Pay rent');
    await act(() => jest.advanceTimersByTimeAsync(1000));
    expect(readHighlightedRows('Tasks')).toEqual(['Pay rent']);

    await changeOnOtherDevice(server, 'Pay rent', () => ({ status: 'archived' }));
    await changeAppState('active');
    await act(() => jest.advanceTimersByTimeAsync(500));

    expect(screen.queryByText('Pay rent')).toBeNull();
    expect(screen).toHavePathname('/tasks');
    expect(screen.getByText('Every task is Done, Canceled, or Archived.')).toBeOnTheScreen();
  });
});

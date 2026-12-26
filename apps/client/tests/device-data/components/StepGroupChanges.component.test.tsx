import { act, screen, userEvent } from '@testing-library/react-native';

import { DeviceServerFake } from '../../_fakes/device-data/device-server.fake';
import { openSignedInScreens } from '../../_fixtures/authentication/app-routes';
import { createDeviceAppClients } from '../../_fixtures/device-data/device-app-clients';
import { openDeviceDatabase } from '../../_fixtures/device-data/device-database';
import { renameItem, setLoops } from '../../_fixtures/task/step-list';
import { toStepOutline } from '../../_fixtures/task/step-outline';
import { toTabataTask } from '../../_fixtures/task/tabata-task';

beforeEach(() => {
  jest.useFakeTimers();
});

afterEach(() => {
  jest.useRealTimers();
});

describe('step group changes that do not reach the server at once', () => {
  it('sends new loops of Round made offline once online, and sends a new name again after the server failed', async () => {
    const id = '5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11';
    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });
    const server = new DeviceServerFake({ tasks: [{ ...toTabataTask(true), id }] });
    const database = await openDeviceDatabase();
    await openSignedInScreens(createDeviceAppClients(database, server), `/tasks/${id}`);
    await screen.findByRole('button', { name: 'Expand Round' });

    await act(async () => server.connectionEvents.change(false));
    await setLoops(user, 'Round', '5');
    await act(() => jest.advanceTimersByTimeAsync(1000));

    expect(screen.getByLabelText('Loops: 5')).toBeOnTheScreen();
    expect(toStepOutline(server.taskApi.tasks[0])).toEqual(['Round x 8: Work, Rest', 'Set break']);

    await act(async () => server.connectionEvents.change(true));
    await act(() => jest.advanceTimersByTimeAsync(1000));

    expect(toStepOutline(server.taskApi.tasks[0])).toEqual(['Round x 5: Work, Rest', 'Set break']);

    server.fail('saveTask');
    await renameItem(user, 'Round', 'Set');
    await act(() => jest.advanceTimersByTimeAsync(1000));

    expect(toStepOutline(server.taskApi.tasks[0])).toEqual(['Round x 5: Work, Rest', 'Set break']);

    server.accept('saveTask');
    await act(() => jest.advanceTimersByTimeAsync(20_000));

    expect(toStepOutline(server.taskApi.tasks[0])).toEqual(['Set x 5: Work, Rest', 'Set break']);
  });
});

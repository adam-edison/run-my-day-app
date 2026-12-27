import { act, screen, userEvent } from '@testing-library/react-native';

import { DeviceServerFake } from '../../_fakes/device-data/device-server.fake';
import { MusicCatalogFake } from '../../_fakes/music-library/music-catalog.fake';
import { openSignedInScreens } from '../../_fixtures/authentication/app-routes';
import { createDeviceAppClients } from '../../_fixtures/device-data/device-app-clients';
import { openDeviceDatabase } from '../../_fixtures/device-data/device-database';
import { toCatalogTrack } from '../../_fixtures/music-library/catalog-track';
import {
  readTrackNames,
  toPlaylist,
  toSavedTitles,
  toTrack,
} from '../../_fixtures/playlist/test-playlist';

beforeEach(() => {
  jest.useFakeTimers();
});

afterEach(() => {
  jest.useRealTimers();
});

describe('an open playlist while another device makes changes', () => {
  it('shows the new name within 2 seconds, and still saves the next change', async () => {
    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });
    const kitchen = toPlaylist('Kitchen', [toTrack('Sunday Socks'), toTrack('Second Cup')]);
    const server = new DeviceServerFake({ playlists: [kitchen] });
    const database = await openDeviceDatabase();
    const clients = createDeviceAppClients(database, server);
    await openSignedInScreens(clients, `/playlists/${kitchen.id}`);
    const name = await screen.findByLabelText('Name');
    await server.playlistApi.savePlaylist({ id: kitchen.id, name: 'Kitchen radio' });

    await act(async () => server.changeStream.sendSignal({ type: 'changed', area: 'copy' }));
    await act(() => jest.advanceTimersByTimeAsync(2000));

    expect(name).toHaveDisplayValue('Kitchen radio');
    await user.press(screen.getByRole('button', { name: 'Select' }));
    await user.press(screen.getByRole('checkbox', { name: 'Select Sunday Socks' }));
    await user.press(screen.getByRole('button', { name: 'Remove from playlist' }));
    await user.press(screen.getByRole('button', { name: 'Done' }));
    await act(() => jest.advanceTimersByTimeAsync(2000));

    expect(readTrackNames()).toEqual(['Second Cup']);
    expect(server.playlistApi.savedPlaylists[0]?.name).toBe('Kitchen radio');
    expect(toSavedTitles(server.playlistApi.savedPlaylists[0])).toEqual(['Second Cup']);
  });

  it('becomes read-only when another device archives it', async () => {
    const kitchen = toPlaylist('Kitchen', [toTrack('Sunday Socks')]);
    const server = new DeviceServerFake({ playlists: [kitchen] });
    const database = await openDeviceDatabase();
    const clients = createDeviceAppClients(database, server);
    await openSignedInScreens(clients, `/playlists/${kitchen.id}`);
    await screen.findByLabelText('Move Sunday Socks');
    await server.playlistApi.archivePlaylist({ id: kitchen.id });

    await act(async () => server.changeStream.sendSignal({ type: 'changed', area: 'copy' }));
    await act(() => jest.advanceTimersByTimeAsync(2000));

    expect(screen.getByText('Archived, read-only')).toBeOnTheScreen();
    expect(screen.queryByLabelText('Move Sunday Socks')).toBeNull();
    expect(screen.queryByRole('button', { name: 'Add tracks' })).toBeNull();
  });

  it('shows the new name in the open "Add to a playlist" sheet within 2 seconds', async () => {
    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });
    const kitchen = toPlaylist('Kitchen');
    const server = new DeviceServerFake({ playlists: [kitchen] });
    const database = await openDeviceDatabase();
    const clients = createDeviceAppClients(database, server);
    const kettle = toCatalogTrack('a.mp3', { title: 'Slow Kettle' });
    const musicCatalog = new MusicCatalogFake([], [], [kettle]);
    await openSignedInScreens({ ...clients, musicCatalog }, '/library');
    await user.press(await screen.findByRole('button', { name: 'Add Slow Kettle to a playlist' }));
    await screen.findByRole('button', { name: 'Kitchen, 0 tracks' });
    await server.playlistApi.savePlaylist({ id: kitchen.id, name: 'Kitchen radio' });

    await act(async () => server.changeStream.sendSignal({ type: 'changed', area: 'copy' }));
    await act(() => jest.advanceTimersByTimeAsync(2000));

    expect(screen.getByRole('button', { name: 'Kitchen radio, 0 tracks' })).toBeOnTheScreen();
  });
});

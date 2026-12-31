import { act, userEvent } from '@testing-library/react-native';
import { screen } from 'expo-router/testing-library';

import { MusicCatalogClient } from '../../../src/music-library/api/music-catalog.client';
import { SessionFake } from '../../_fakes/authentication/session.fake';
import { PersonalDeviceDataFake } from '../../_fakes/device-data/personal-device-data.fake';
import { createAppClientsFake } from '../../_fixtures/app-clients.fake';
import { openSignedInScreens } from '../../_fixtures/authentication/app-routes';
import { openDeviceDatabase } from '../../_fixtures/device-data/device-database';
import { createOpenDeviceData } from '../../_fixtures/device-data/open-device-data';
import { saveTracks } from '../../_fixtures/music-library/saved-tracks';
import { toScannedTrack } from '../../_fixtures/music-library/scanned-track';

describe('the music of two accounts on one device', () => {
  it('shows a second account no tracks and no folders after the session of the first account expires', async () => {
    const adaData = createOpenDeviceData(await openDeviceDatabase());
    const graceData = createOpenDeviceData(await openDeviceDatabase());
    const adaCatalog = new MusicCatalogClient({ deviceData: adaData });
    const tracks = [{ ...toScannedTrack('music', 'a.mp3'), title: 'Private Song' }];
    await adaCatalog.addFolder({ id: 'music', name: 'Music' });
    await saveTracks(adaCatalog, tracks, '2026-12-01T08:00:00.000Z');
    const deviceData = new PersonalDeviceDataFake({ ada: adaData, grace: graceData });
    const musicCatalog = new MusicCatalogClient({ deviceData });
    const session = new SessionFake('signed-in');
    const clients = { ...createAppClientsFake({ session, musicCatalog }), deviceData };
    await openSignedInScreens(clients, '/library');
    const user = userEvent.setup();
    expect(await screen.findByText('Private Song')).toBeOnTheScreen();

    await act(async () => session.publish('signed-out'));
    expect(await screen.findByRole('heading', { name: 'Sign in' })).toBeOnTheScreen();
    await act(async () => session.publish('signed-in', 'grace'));
    await user.press(await screen.findByRole('tab', { name: 'Music' }));

    expect(
      await screen.findByText('No tracks yet. Add a music folder and scan it.')
    ).toBeOnTheScreen();
    expect(screen.queryByText('Private Song')).not.toBeOnTheScreen();
    await user.press(screen.getByRole('button', { name: 'Open music folders' }));
    expect(await screen.findByText('No tracks yet')).toBeOnTheScreen();
    expect(screen.queryByRole('button', { name: 'Remove Music' })).not.toBeOnTheScreen();
  });
});

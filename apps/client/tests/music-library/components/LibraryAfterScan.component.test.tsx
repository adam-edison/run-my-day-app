import type { TagsRead } from '@run-my-day/core/music-library-screen';
import { act, userEvent } from '@testing-library/react-native';
import { screen } from 'expo-router/testing-library';

import { MusicCatalogClient } from '../../../src/music-library/api/music-catalog.client';
import { MusicFolderAccessFake } from '../../_fakes/music-library/music-folder-access.fake';
import { createAppClientsFake } from '../../_fixtures/app-clients.fake';
import { openDeviceDatabase } from '../../_fixtures/device-data/device-database';
import { createOpenDeviceData } from '../../_fixtures/device-data/open-device-data';
import { addFilter, openValues } from '../../_fixtures/music-library/library-filters';
import { toScannedTrack } from '../../_fixtures/music-library/scanned-track';
import { openTasks } from '../../_fixtures/task/task-routes';

describe('the Library after a scan and after a folder is removed', () => {
  it('lists the scanned track when a scan ends while the Library is open', async () => {
    const heldRead = Promise.withResolvers<TagsRead>();
    const deviceData = createOpenDeviceData(await openDeviceDatabase());
    const musicCatalog = new MusicCatalogClient({ deviceData });
    await musicCatalog.addFolder({ id: 'music', name: 'Music' });
    const musicFolderAccess = new MusicFolderAccessFake([], {
      music: { 'calm.mp3': heldRead.promise },
    });
    const clients = createAppClientsFake({ musicCatalog, musicFolderAccess });
    await openTasks(clients, '/settings/music-library');
    const user = userEvent.setup();

    await user.press(await screen.findByRole('button', { name: 'Scan' }));
    expect(await screen.findByText('0 / 1 files')).toBeOnTheScreen();
    await user.press(screen.getByRole('tab', { name: 'Music' }));
    expect(
      await screen.findByText('No tracks yet. Add a music folder and scan it.')
    ).toBeOnTheScreen();
    const tags = { title: 'Calm Water', lengthInSeconds: 200 };
    await act(async () => heldRead.resolve({ type: 'read', tags }));

    expect(await screen.findByText('Calm Water')).toBeOnTheScreen();
  });

  it('keeps a chosen artist in the filter when a scan finds no more tracks of that artist', async () => {
    const deviceData = createOpenDeviceData(await openDeviceDatabase());
    const musicCatalog = new MusicCatalogClient({ deviceData });
    await musicCatalog.addFolder({ id: 'music', name: 'Music' });
    const zoeTrack = { ...toScannedTrack('music', 'b.mp3'), artist: 'Zoe' };
    await musicCatalog.saveScan(
      [
        {
          type: 'read',
          folderId: 'music',
          tracks: [{ ...toScannedTrack('music', 'a.mp3'), artist: 'Ada' }, zoeTrack],
          unaddedFiles: [],
        },
      ],
      '2026-12-01T08:00:00.000Z'
    );
    const heldRead = Promise.withResolvers<TagsRead>();
    const musicFolderAccess = new MusicFolderAccessFake([], {
      music: { 'b.mp3': heldRead.promise },
    });
    const clients = createAppClientsFake({ musicCatalog, musicFolderAccess });
    await openTasks(clients, '/settings/music-library');
    const user = userEvent.setup();
    await user.press(await screen.findByRole('button', { name: 'Scan' }));
    await user.press(screen.getByRole('tab', { name: 'Music' }));
    await screen.findByRole('button', { name: 'More' });
    await addFilter(user, 'Artist');
    const list = await openValues(user, 'Artist');
    await user.press(list.getByRole('checkbox', { name: 'Ada' }));
    await user.press(list.getByRole('button', { name: 'Close' }));
    expect(screen.getByText('1 of 2 tracks match')).toBeOnTheScreen();

    await act(async () =>
      heldRead.resolve({ type: 'read', tags: { artist: 'Zoe', lengthInSeconds: 200 } })
    );

    expect(await screen.findByText('0 of 1 track matches')).toBeOnTheScreen();
    await user.press(screen.getByRole('button', { name: 'Ada' }));
    expect(screen.getByText('1 of 1 track matches')).toBeOnTheScreen();
  });

  it('is empty again, with no link to files not added, after the folder is removed', async () => {
    const deviceData = createOpenDeviceData(await openDeviceDatabase());
    const musicCatalog = new MusicCatalogClient({ deviceData });
    await musicCatalog.addFolder({ id: 'music', name: 'Music' });
    const musicFolderAccess = new MusicFolderAccessFake([], {
      music: {
        'calm.mp3': { type: 'read', tags: { title: 'Calm Water', lengthInSeconds: 200 } },
        'live.mp3': { type: 'read', tags: {} },
      },
    });
    const clients = createAppClientsFake({ musicCatalog, musicFolderAccess });
    await openTasks(clients, '/settings/music-library');
    const user = userEvent.setup();
    await user.press(await screen.findByRole('button', { name: 'Scan' }));
    await user.press(await screen.findByRole('link', { name: '1 file not added' }));
    expect(await screen.findByText('Music/live.mp3')).toBeOnTheScreen();
    await user.press(screen.getByRole('button', { name: 'Back' }));

    await user.press(await screen.findByRole('button', { name: 'Remove Music' }));

    expect(await screen.findByText('No tracks yet')).toBeOnTheScreen();
    expect(screen.queryByRole('link', { name: /not added/ })).not.toBeOnTheScreen();
    await user.press(screen.getByRole('tab', { name: 'Music' }));
    expect(
      await screen.findByText('No tracks yet. Add a music folder and scan it.')
    ).toBeOnTheScreen();
  });
});

import { userEvent, waitFor, within } from '@testing-library/react-native';
import { screen } from 'expo-router/testing-library';

import { MusicCatalogFake } from '../../_fakes/music-library/music-catalog.fake';
import { MusicFolderAccessFake } from '../../_fakes/music-library/music-folder-access.fake';
import { PlaylistApiFake } from '../../_fakes/playlist/playlist-api.fake';
import { createAppClientsFake } from '../../_fixtures/app-clients.fake';
import { openSettings } from '../../_fixtures/day-and-time/settings-routes';
import { openDeviceDatabase } from '../../_fixtures/device-data/device-database';
import { openDeviceMusic } from '../../_fixtures/device-data/device-music';
import { toScannedTrack } from '../../_fixtures/music-library/scanned-track';
import { openMusicScreens } from '../../_fixtures/playlist/playlist-routes';
import { readTrackNames, toPlaylist, toTrack } from '../../_fixtures/playlist/test-playlist';

describe('the playlist tracks that a scan changed', () => {
  it('counts a renamed file in the Music library settings, and lists its old and new name', async () => {
    const { catalog, savePlaylists } = await openDeviceMusic(await openDeviceDatabase());
    await catalog.addFolder({ id: 'music', name: 'Music' });
    savePlaylists([toPlaylist('Kitchen', [toTrack('Open Road', { fileName: 'open-road.mp3' })])]);
    const tags = {
      title: 'Open Road',
      artist: 'Lumen Trio',
      album: 'Daylight',
      lengthInSeconds: 180,
    };
    const musicFolderAccess = new MusicFolderAccessFake([], {
      music: { '02 - Open Road.mp3': { type: 'read', tags } },
    });
    const clients = createAppClientsFake({ musicCatalog: catalog, musicFolderAccess });
    await openSettings(clients, '/settings/music-library');
    const user = userEvent.setup();

    await user.press(await screen.findByRole('button', { name: 'Scan' }));
    await user.press(await screen.findByRole('link', { name: '1 playlist track changed' }));

    expect(
      await screen.findByRole('heading', { name: 'Changed playlist tracks' })
    ).toBeOnTheScreen();
    const list = within(screen.getByLabelText('Changed playlist tracks'));
    expect(list.getByText('Open Road')).toBeOnTheScreen();
    expect(list.getByText('In Kitchen')).toBeOnTheScreen();
    expect(list.getByText('File name')).toBeOnTheScreen();
    expect(list.getByText('open-road.mp3')).toBeOnTheScreen();
    expect(list.getByText('02 - Open Road.mp3')).toBeOnTheScreen();
    expect(list.queryByText('Title')).not.toBeOnTheScreen();
    expect(list.queryByText('Length')).not.toBeOnTheScreen();
  });

  it('takes the row away after a second scan that changes nothing', async () => {
    const { catalog, savePlaylists } = await openDeviceMusic(await openDeviceDatabase());
    await catalog.addFolder({ id: 'music', name: 'Music' });
    savePlaylists([toPlaylist('Kitchen', [toTrack('Open Road')])]);
    const tags = {
      title: 'Open Road',
      artist: 'Lumen Trio',
      album: 'Daylight',
      lengthInSeconds: 180,
    };
    const musicFolderAccess = new MusicFolderAccessFake([], {
      music: { '02 - Open Road.mp3': { type: 'read', tags } },
    });
    const clients = createAppClientsFake({ musicCatalog: catalog, musicFolderAccess });
    await openSettings(clients, '/settings/music-library');
    const user = userEvent.setup();
    await user.press(await screen.findByRole('button', { name: 'Scan' }));
    await screen.findByRole('link', { name: '1 playlist track changed' });

    await user.press(screen.getByRole('button', { name: 'Scan' }));

    await waitFor(() => {
      expect(screen.getByRole('button', { name: 'Scan' })).toBeEnabled();
      expect(screen.queryByRole('link', { name: /changed$/ })).not.toBeOnTheScreen();
    });
  });

  it('shows no row when the scan finds the same file for each playlist track', async () => {
    const { catalog, savePlaylists } = await openDeviceMusic(await openDeviceDatabase());
    await catalog.addFolder({ id: 'music', name: 'Music' });
    savePlaylists([toPlaylist('Kitchen', [toTrack('Open Road', { fileName: 'open-road.mp3' })])]);
    const tags = {
      title: 'Open Road',
      artist: 'Lumen Trio',
      album: 'Daylight',
      lengthInSeconds: 180,
    };
    const musicFolderAccess = new MusicFolderAccessFake([], {
      music: { 'Road/open-road.mp3': { type: 'read', tags } },
    });
    const clients = createAppClientsFake({ musicCatalog: catalog, musicFolderAccess });
    await openSettings(clients, '/settings/music-library');
    const user = userEvent.setup();

    await user.press(await screen.findByRole('button', { name: 'Scan' }));

    expect(await screen.findByText('1 track')).toBeOnTheScreen();
    expect(screen.queryByRole('link', { name: /changed$/ })).not.toBeOnTheScreen();
  });

  it('names both playlists of a track, and shows "None" for the album that the new file lacks', async () => {
    const musicCatalog = new MusicCatalogFake();
    jest.spyOn(musicCatalog, 'listChangedTracks').mockResolvedValue([
      {
        id: 'dawn',
        title: 'Dawn',
        playlistNames: ['Focus', 'Kitchen'],
        changes: [{ detail: 'album', before: 'Daylight', after: null }],
      },
    ]);

    await openSettings(createAppClientsFake({ musicCatalog }), '/settings/changed-tracks');

    expect(await screen.findByText('In Focus, Kitchen')).toBeOnTheScreen();
    expect(screen.getByText('Album')).toBeOnTheScreen();
    expect(screen.getByText('Daylight')).toBeOnTheScreen();
    expect(screen.getByText('None')).toBeOnTheScreen();
  });

  it('leaves out a track after it is removed from its playlist', async () => {
    const { catalog, savePlaylists } = await openDeviceMusic(await openDeviceDatabase());
    const tracks = [toTrack('Open Road'), toTrack('Dawn')];
    const kitchen = toPlaylist('Kitchen', tracks);
    savePlaylists([kitchen]);
    await catalog.addFolder({ id: 'music', name: 'Music' });
    await catalog.saveScan(
      [
        {
          type: 'read',
          folderId: 'music',
          tracks: tracks.map(({ fileName, ...tags }) => ({
            ...toScannedTrack('music', `new-${fileName}`),
            ...tags,
          })),
          unaddedFiles: [],
        },
      ],
      '2026-12-21T09:00:00.000Z'
    );
    savePlaylists([{ ...kitchen, entries: kitchen.entries.slice(1) }]);

    const clients = createAppClientsFake({ musicCatalog: catalog });
    await openSettings(clients, '/settings/changed-tracks');

    expect(await screen.findAllByText('Dawn')).not.toHaveLength(0);
    expect(screen.queryByText('Open Road')).not.toBeOnTheScreen();
  });

  it('keeps the title "Open Road" in the playlist after a scan finds "Open Road (Live)"', async () => {
    const { catalog, savePlaylists } = await openDeviceMusic(await openDeviceDatabase());
    const kitchen = toPlaylist('Kitchen', [toTrack('Open Road')]);
    savePlaylists([kitchen]);
    await catalog.addFolder({ id: 'music', name: 'Music' });
    await catalog.saveScan(
      [
        {
          type: 'read',
          folderId: 'music',
          tracks: [{ ...toScannedTrack('music', 'live.mp3'), title: 'Open Road (Live)' }],
          unaddedFiles: [],
        },
      ],
      '2026-12-21T09:00:00.000Z'
    );

    await openMusicScreens(`/playlists/${kitchen.id}`, {
      musicCatalog: catalog,
      playlistApi: new PlaylistApiFake([kitchen]),
    });

    await screen.findByLabelText('Tracks in this playlist');
    expect(readTrackNames()).toEqual(['Open Road']);
  });

  it('says that the last scan changed nothing when the list is empty', async () => {
    await openSettings(createAppClientsFake(), '/settings/changed-tracks');

    expect(await screen.findByText('The last scan changed no playlist tracks.')).toBeOnTheScreen();
  });

  it('says that loading failed, and shows the page after Try again', async () => {
    const musicCatalog = new MusicCatalogFake();
    jest
      .spyOn(musicCatalog, 'listChangedTracks')
      .mockRejectedValueOnce(new Error('The disk is full'));
    await openSettings(createAppClientsFake({ musicCatalog }), '/settings/changed-tracks');
    const user = userEvent.setup();

    expect(await screen.findByText('Your changed tracks could not be loaded.')).toBeOnTheScreen();
    await user.press(screen.getByRole('button', { name: 'Try again' }));

    expect(await screen.findByText('The last scan changed no playlist tracks.')).toBeOnTheScreen();
  });
});

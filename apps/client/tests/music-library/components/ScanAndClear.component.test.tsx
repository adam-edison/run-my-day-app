import type { TagsRead } from '@run-my-day/core/music-library-screen';
import { act, userEvent } from '@testing-library/react-native';
import { screen } from 'expo-router/testing-library';

import { MusicCatalogFake } from '../../_fakes/music-library/music-catalog.fake';
import { MusicFolderAccessFake } from '../../_fakes/music-library/music-folder-access.fake';
import { ScreenWakeLockFake } from '../../_fakes/screen-wake-lock/screen-wake-lock.fake';
import { createAppClientsFake } from '../../_fixtures/app-clients.fake';
import { watchAppState } from '../../_fixtures/app-state';
import { openSettings } from '../../_fixtures/day-and-time/settings-routes';
import { toScannedTrack } from '../../_fixtures/music-library/scanned-track';
import { passSeconds } from '../../_fixtures/routine-run/timed-run';

const music = { id: 'music', name: 'Music', problem: null };
const addedAt = '2026-12-01T08:00:00.000Z';

afterEach(() => {
  jest.useRealTimers();
  jest.restoreAllMocks();
});

describe('a scan and a cleared library on the Music library page', () => {
  it('says "Finding music" with "1,020 / 1,340 folders" while a scan lists the folders', async () => {
    const musicCatalog = new MusicCatalogFake([music]);
    const musicFolderAccess = new MusicFolderAccessFake();
    jest.spyOn(musicFolderAccess, 'openFolders').mockImplementation((_folderIds, listing) => {
      listing.reportFolders({ checkedCount: 1020, foundCount: 1340 });
      return new Promise(() => undefined);
    });
    const clients = createAppClientsFake({ musicCatalog, musicFolderAccess });
    await openSettings(clients, '/settings/music-library');
    const user = userEvent.setup();

    await user.press(await screen.findByRole('button', { name: 'Scan' }));

    expect(await screen.findByText('Finding music')).toBeOnTheScreen();
    expect(screen.getByText('1,020 / 1,340 folders')).toBeOnTheScreen();
  });

  it('keeps the track that was read, and shows Scan again, after Stop', async () => {
    const musicCatalog = new MusicCatalogFake([music]);
    const heldRead = Promise.withResolvers<TagsRead>();
    const musicFolderAccess = new MusicFolderAccessFake([], {
      music: {
        'a.mp3': { type: 'read', tags: { lengthInSeconds: 200 } },
        'b.mp3': heldRead.promise,
      },
    });
    const clients = createAppClientsFake({ musicCatalog, musicFolderAccess });
    await openSettings(clients, '/settings/music-library');
    const user = userEvent.setup();
    await user.press(await screen.findByRole('button', { name: 'Scan' }));
    expect(await screen.findByText('1 / 2 files')).toBeOnTheScreen();

    await user.press(screen.getByRole('button', { name: 'Stop' }));

    expect(await screen.findByText('1 track')).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: 'Scan' })).toBeEnabled();
    expect(screen.queryByRole('alert')).not.toBeOnTheScreen();
  });

  it('keeps the screen on during a scan, also on another page, and lets go when it ends', async () => {
    const musicCatalog = new MusicCatalogFake([music]);
    const heldRead = Promise.withResolvers<TagsRead>();
    const musicFolderAccess = new MusicFolderAccessFake([], {
      music: { 'a.mp3': heldRead.promise },
    });
    const screenWakeLock = new ScreenWakeLockFake();
    const clients = createAppClientsFake({ musicCatalog, musicFolderAccess, screenWakeLock });
    await openSettings(clients, '/settings/music-library');
    const user = userEvent.setup();

    await user.press(await screen.findByRole('button', { name: 'Scan' }));
    expect(await screen.findByText('0 / 1 files')).toBeOnTheScreen();
    await user.press(screen.getByRole('button', { name: 'Back' }));
    expect(screenWakeLock.events).toEqual(['taken 1']);
    await act(async () => heldRead.resolve({ type: 'read', tags: { lengthInSeconds: 200 } }));

    expect(await screen.findByText('1 track')).toBeOnTheScreen();
    expect(screenWakeLock.events).toEqual(['taken 1', 'released 1']);
  });

  it('says nothing after 2 minutes in the background, and says that it failed after 60 seconds on the screen', async () => {
    jest.useFakeTimers();
    const sendAppState = watchAppState();
    const musicCatalog = new MusicCatalogFake([music]);
    const musicFolderAccess = new MusicFolderAccessFake([], {
      music: { 'a.mp3': new Promise<TagsRead>(() => undefined) },
    });
    const clients = createAppClientsFake({ musicCatalog, musicFolderAccess });
    await openSettings(clients, '/settings/music-library');
    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });
    await user.press(await screen.findByRole('button', { name: 'Scan' }));
    expect(await screen.findByText('0 / 1 files')).toBeOnTheScreen();

    await sendAppState('background');
    await passSeconds(120);
    await sendAppState('active');
    expect(screen.getByText('0 / 1 files')).toBeOnTheScreen();
    await passSeconds(61);

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'The scan could not finish. Press Scan to try again.'
    );
    expect(screen.getByRole('button', { name: 'Scan' })).toBeEnabled();
  });

  it('clears the 2 tracks and the file not added after "Clear", and keeps the folder', async () => {
    const tracks = ['a.mp3', 'b.mp3'].map(path => ({ ...toScannedTrack('music', path), addedAt }));
    const unadded = { folderId: 'music', path: 'live.mp3', reason: 'noLength' as const };
    const musicCatalog = new MusicCatalogFake([music], [unadded], tracks);
    await openSettings(createAppClientsFake({ musicCatalog }), '/settings/music-library');
    const user = userEvent.setup();
    await user.press(await screen.findByRole('button', { name: 'More' }));

    await user.press(await screen.findByRole('menuitem', { name: 'Clear library' }));
    expect(await screen.findByText('Clear your library?')).toBeOnTheScreen();
    expect(
      screen.getByText(
        'This removes all 2 tracks from the library. Your music files, folders, and playlists stay.'
      )
    ).toBeOnTheScreen();
    await user.press(screen.getByRole('button', { name: 'Clear' }));

    expect(await screen.findByText('No tracks yet')).toBeOnTheScreen();
    expect(screen.queryByRole('link', { name: /not added/ })).not.toBeOnTheScreen();
    expect(screen.getByRole('button', { name: 'Remove Music' })).toBeEnabled();
    expect(screen.queryByRole('button', { name: 'More' })).not.toBeOnTheScreen();
  });

  it('keeps the track after "Cancel"', async () => {
    const tracks = [{ ...toScannedTrack('music', 'a.mp3'), addedAt }];
    const musicCatalog = new MusicCatalogFake([music], [], tracks);
    await openSettings(createAppClientsFake({ musicCatalog }), '/settings/music-library');
    const user = userEvent.setup();
    await user.press(await screen.findByRole('button', { name: 'More' }));
    await user.press(await screen.findByRole('menuitem', { name: 'Clear library' }));

    await user.press(await screen.findByRole('button', { name: 'Cancel' }));

    expect(screen.queryByText('Clear your library?')).not.toBeOnTheScreen();
    expect(screen.getByText('1 track')).toBeOnTheScreen();
  });

  it('says that the library could not be cleared when the device cannot save', async () => {
    const tracks = [{ ...toScannedTrack('music', 'a.mp3'), addedAt }];
    const musicCatalog = new MusicCatalogFake([music], [], tracks);
    jest.spyOn(musicCatalog, 'clearTracks').mockRejectedValue(new Error('The disk is full'));
    await openSettings(createAppClientsFake({ musicCatalog }), '/settings/music-library');
    const user = userEvent.setup();
    await user.press(await screen.findByRole('button', { name: 'More' }));
    await user.press(await screen.findByRole('menuitem', { name: 'Clear library' }));

    await user.press(await screen.findByRole('button', { name: 'Clear' }));

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Your library could not be cleared. Try again.'
    );
    expect(screen.getByText('1 track')).toBeOnTheScreen();
  });
});

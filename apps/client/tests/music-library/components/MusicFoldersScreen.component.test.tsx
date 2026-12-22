import { userEvent } from '@testing-library/react-native';
import { act, screen } from 'expo-router/testing-library';

import type { TagsRead } from '@run-my-day/core/music-library-screen';

import { MusicCatalogFake } from '../../_fakes/music-library/music-catalog.fake';
import { MusicFolderAccessFake } from '../../_fakes/music-library/music-folder-access.fake';
import { createAppClientsFake } from '../../_fixtures/app-clients.fake';
import { openSettings } from '../../_fixtures/day-and-time/settings-routes';

describe('music library in settings', () => {
  it('shows Add folder, a disabled Scan, and "No tracks yet" before any folder is added', async () => {
    await openSettings(createAppClientsFake());

    expect(await screen.findByText('No tracks yet')).toBeOnTheScreen();
    expect(screen.getByRole('heading', { name: 'Music Library' })).toBeOnTheScreen();
    expect(screen.queryByRole('button', { name: /^Remove / })).not.toBeOnTheScreen();
    expect(screen.getByRole('button', { name: 'Add folder' })).toBeEnabled();
    expect(screen.getByRole('button', { name: 'Scan' })).toBeDisabled();
  });

  it('adds the picked folder "Workout", scans it, and says "2 tracks" and "1 file not added"', async () => {
    const musicFolderAccess = new MusicFolderAccessFake(
      [{ type: 'picked', folder: { id: 'workout', name: 'Workout' } }],
      {
        workout: {
          'Eye of the Tiger.mp3': { type: 'read', tags: { lengthInSeconds: 245 } },
          'Thunderstruck.mp3': { type: 'read', tags: { lengthInSeconds: 292 } },
          'live.mp3': { type: 'read', tags: {} },
          'notes.txt': { type: 'unreadable' },
        },
      }
    );
    await openSettings(createAppClientsFake({ musicFolderAccess }));
    const user = userEvent.setup();

    await user.press(await screen.findByRole('button', { name: 'Add folder' }));
    await screen.findByRole('button', { name: 'Remove Workout' });
    await user.press(screen.getByRole('button', { name: 'Scan' }));

    expect(await screen.findByText('2 tracks')).toBeOnTheScreen();
    expect(screen.getByText('1 file not added')).toBeOnTheScreen();
  });

  it('shows "0 / 1 files" and disables every button during a scan', async () => {
    const heldRead = Promise.withResolvers<TagsRead>();
    const musicCatalog = new MusicCatalogFake([{ id: 'workout', name: 'Workout', problem: null }]);
    const musicFolderAccess = new MusicFolderAccessFake([], {
      workout: { 'song.mp3': heldRead.promise },
    });
    await openSettings(createAppClientsFake({ musicCatalog, musicFolderAccess }));
    const user = userEvent.setup();

    await user.press(await screen.findByRole('button', { name: 'Scan' }));

    expect(await screen.findByText('0 / 1 files')).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: 'Add folder' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Scan' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Remove Workout' })).toBeDisabled();
    await act(async () => heldRead.resolve({ type: 'read', tags: { lengthInSeconds: 200 } }));
    expect(await screen.findByText('1 track')).toBeOnTheScreen();
  });

  it('marks a missing folder "Not found" and a refused folder "No access" after a scan', async () => {
    const musicCatalog = new MusicCatalogFake([
      { id: 'card', name: 'Card', problem: null },
      { id: 'private', name: 'Private', problem: null },
    ]);
    const musicFolderAccess = new MusicFolderAccessFake([], { private: 'refused' });
    await openSettings(createAppClientsFake({ musicCatalog, musicFolderAccess }));
    const user = userEvent.setup();

    await user.press(await screen.findByRole('button', { name: 'Scan' }));

    expect(await screen.findByText('Not found')).toBeOnTheScreen();
    expect(screen.getByText('No access')).toBeOnTheScreen();
  });

  it('names the listed folder when the picked folder contains it', async () => {
    const musicFolderAccess = new MusicFolderAccessFake([
      { type: 'containsListed', folderName: 'Rock' },
    ]);
    await openSettings(createAppClientsFake({ musicFolderAccess }));
    const user = userEvent.setup();

    await user.press(await screen.findByRole('button', { name: 'Add folder' }));

    expect(
      await screen.findByText(
        'This folder contains "Rock", which is already on your list. Remove "Rock" first.'
      )
    ).toBeOnTheScreen();
  });

  it('says "You can add up to 20 music folders." when a 21st folder is added', async () => {
    const folders = Array.from({ length: 20 }, (_, index) => ({
      id: `folder-${index + 1}`,
      name: `Folder ${index + 1}`,
      problem: null,
    }));
    const musicCatalog = new MusicCatalogFake(folders);
    await openSettings(createAppClientsFake({ musicCatalog }));
    const user = userEvent.setup();

    await user.press(await screen.findByRole('button', { name: 'Add folder' }));

    expect(screen.getByText('You can add up to 20 music folders.')).toBeOnTheScreen();
    expect(screen.getAllByRole('button', { name: /^Remove / })).toHaveLength(20);
  });

  it('says to use Chrome, with no buttons, in a browser that cannot read folders', async () => {
    const musicFolderAccess = new MusicFolderAccessFake();
    jest.spyOn(musicFolderAccess, 'isSupported').mockReturnValue(false);
    await openSettings(createAppClientsFake({ musicFolderAccess }));

    expect(
      await screen.findByText(
        "This browser can't read music folders. Use Chrome on Android or a computer."
      )
    ).toBeOnTheScreen();
    expect(screen.queryByRole('button', { name: 'Scan' })).not.toBeOnTheScreen();
  });

  it('lists each file not added with its folder, its path, and its reason', async () => {
    const musicCatalog = new MusicCatalogFake(
      [{ id: 'workout', name: 'Workout mixes', problem: null }],
      [
        { folderId: 'workout', path: 'Spin 45/03 Intervals.mp3', reason: 'noLength' },
        { folderId: 'workout', path: 'broken-download.m4a', reason: 'unreadableTags' },
      ]
    );
    await openSettings(createAppClientsFake({ musicCatalog }), '/settings/files-not-added');

    expect(await screen.findByText('Workout mixes/Spin 45/03 Intervals.mp3')).toBeOnTheScreen();
    expect(screen.getByText('No length in its tags')).toBeOnTheScreen();
    expect(screen.getByText('Workout mixes/broken-download.m4a')).toBeOnTheScreen();
    expect(screen.getByText('Its tags could not be read')).toBeOnTheScreen();
  });

  it('says that no files were left out when "Files not added" opens before any scan', async () => {
    await openSettings(createAppClientsFake(), '/settings/files-not-added');

    expect(await screen.findByText('No files were left out.')).toBeOnTheScreen();
  });

  it('says that loading failed on "Files not added", and shows the page after Try again', async () => {
    const musicCatalog = new MusicCatalogFake();
    jest.spyOn(musicCatalog, 'readSummary').mockRejectedValueOnce(new Error('The disk is full'));
    await openSettings(createAppClientsFake({ musicCatalog }), '/settings/files-not-added');
    const user = userEvent.setup();

    expect(await screen.findByText('Your music folders could not be loaded.')).toBeOnTheScreen();
    expect(screen.queryByText('No files were left out.')).not.toBeOnTheScreen();
    await user.press(screen.getByRole('button', { name: 'Try again' }));

    expect(await screen.findByText('No files were left out.')).toBeOnTheScreen();
  });

  it('says "Finding your music files…" while a scan lists the folders', async () => {
    const musicCatalog = new MusicCatalogFake([{ id: 'workout', name: 'Workout', problem: null }]);
    const musicFolderAccess = new MusicFolderAccessFake();
    jest.spyOn(musicFolderAccess, 'openFolders').mockReturnValue(new Promise(() => undefined));
    await openSettings(createAppClientsFake({ musicCatalog, musicFolderAccess }));
    const user = userEvent.setup();

    await user.press(await screen.findByRole('button', { name: 'Scan' }));

    expect(await screen.findByText('Finding your music files…')).toBeOnTheScreen();
  });
});

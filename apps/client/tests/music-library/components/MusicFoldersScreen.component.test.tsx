import { userEvent } from '@testing-library/react-native';
import { screen } from 'expo-router/testing-library';

import { MusicCatalogFake } from '../../_fakes/music-library/music-catalog.fake';
import { MusicFolderAccessFake } from '../../_fakes/music-library/music-folder-access.fake';
import { createAppClientsFake } from '../../_fixtures/app-clients.fake';
import { openSettings } from '../../_fixtures/day-and-time/settings-routes';

describe('music folders in settings', () => {
  it('shows no folders, Add folder, a disabled Scan, and "No tracks yet" before any folder is added', async () => {
    await openSettings(createAppClientsFake());

    expect(await screen.findByRole('heading', { name: 'Music Library' })).toBeOnTheScreen();
    expect(
      screen.getByText('Folders on this device that Run My Day scans for music.')
    ).toBeOnTheScreen();
    expect(screen.queryByRole('button', { name: /^Remove / })).not.toBeOnTheScreen();
    expect(screen.getByRole('button', { name: 'Add folder' })).toBeEnabled();
    expect(screen.getByRole('button', { name: 'Scan' })).toBeDisabled();
    expect(screen.getByText('No tracks yet')).toBeOnTheScreen();
  });

  it('adds the picked folder "Workout", scans its 2 audio files, and says "2 tracks"', async () => {
    const musicFolderAccess = new MusicFolderAccessFake(
      [{ type: 'picked', folder: { id: 'workout', name: 'Workout' } }],
      {
        workout: {
          'Eye of the Tiger.mp3': { title: 'Eye of the Tiger', artist: 'Survivor' },
          'no-tags.mp3': {},
          'notes.txt': {},
        },
      }
    );
    await openSettings(createAppClientsFake({ musicFolderAccess }));
    const user = userEvent.setup();

    await user.press(await screen.findByRole('button', { name: 'Add folder' }));
    await screen.findByRole('button', { name: 'Remove Workout' });
    await user.press(screen.getByRole('button', { name: 'Scan' }));

    expect(screen.getByText('Workout')).toBeOnTheScreen();
    expect(await screen.findByText('2 tracks')).toBeOnTheScreen();
  });

  it('removes "Workout" and its tracks at once, and says "No tracks yet"', async () => {
    const musicCatalog = new MusicCatalogFake([{ id: 'workout', name: 'Workout' }]);
    const musicFolderAccess = new MusicFolderAccessFake([], { workout: { 'song.mp3': {} } });
    await openSettings(createAppClientsFake({ musicCatalog, musicFolderAccess }));
    const user = userEvent.setup();
    await user.press(await screen.findByRole('button', { name: 'Scan' }));
    await screen.findByText('1 track');

    await user.press(screen.getByRole('button', { name: 'Remove Workout' }));

    expect(await screen.findByText('No tracks yet')).toBeOnTheScreen();
    expect(screen.queryByText('Workout')).not.toBeOnTheScreen();
  });

  it('says "You can add up to 20 music folders." when a 21st folder is added', async () => {
    const folders = Array.from({ length: 20 }, (_, index) => ({
      id: `folder-${index + 1}`,
      name: `Folder ${index + 1}`,
    }));
    const musicCatalog = new MusicCatalogFake(folders);
    await openSettings(createAppClientsFake({ musicCatalog }));
    const user = userEvent.setup();

    await user.press(await screen.findByRole('button', { name: 'Add folder' }));

    expect(screen.getByText('You can add up to 20 music folders.')).toBeOnTheScreen();
    expect(screen.getAllByRole('button', { name: /^Remove / })).toHaveLength(20);
  });

  it('marks a folder deleted from the device as Missing after a scan', async () => {
    const musicCatalog = new MusicCatalogFake([{ id: 'workout', name: 'Workout' }]);
    await openSettings(createAppClientsFake({ musicCatalog }));
    const user = userEvent.setup();

    await user.press(await screen.findByRole('button', { name: 'Scan' }));

    expect(await screen.findByText('Missing')).toBeOnTheScreen();
    expect(screen.getByText('No tracks yet')).toBeOnTheScreen();
  });
});

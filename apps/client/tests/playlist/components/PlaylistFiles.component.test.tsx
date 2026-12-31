import { act, screen, waitFor, within } from '@testing-library/react-native';

import { themeColors } from '../../../src/theme/theme.domain';
import { openLibraryOnDevice } from '../../_fixtures/music-library/open-track-plays';
import { toScannedTrack } from '../../_fixtures/music-library/scanned-track';
import { saveFinishedScan } from '../../_fixtures/music-library/saved-tracks';
import { toPlaylist, toTrack } from '../../_fixtures/playlist/test-playlist';

const slowKettle = {
  title: 'Slow Kettle',
  artist: 'Mara Lindqvist',
  album: 'Tides',
  lengthInSeconds: 227,
};

const slowKettleFile = { ...toScannedTrack('music', 'slow-kettle.mp3'), ...slowKettle };

describe('the files of a playlist', () => {
  it('shows the new title of a file in its playlist, and still plays the file', async () => {
    const kitchen = toPlaylist('Kitchen', [{ ...slowKettle, fileName: 'slow-kettle.mp3' }]);
    const { user, musicSound, catalog } = await openLibraryOnDevice([slowKettleFile], [kitchen]);
    const retitled = { ...slowKettleFile, title: 'Fast Kettle' };

    await saveFinishedScan(catalog, [retitled], '2026-12-02T08:00:00.000Z');
    await user.press(screen.getByRole('tab', { name: 'Playlists' }));
    await user.press(await screen.findByRole('link', { name: /^Kitchen/ }));
    await user.press(await screen.findByRole('button', { name: 'Play Fast Kettle' }));

    const bar = within(await screen.findByLabelText('Music bar'));
    expect(bar.getByText('Fast Kettle')).toBeOnTheScreen();
    expect(musicSound.startedPaths).toEqual(['slow-kettle.mp3']);
  });

  it('shows a track without its file in gray with a warning icon, and skips it, also when the music bar still holds the track', async () => {
    const slowKettleTrack = { ...slowKettle, fileName: 'slow-kettle.mp3' };
    const kitchen = toPlaylist('Kitchen', [slowKettleTrack, toTrack('Tide')]);
    const { fileName, ...tideTags } = toTrack('Tide');
    const tideFile = { ...toScannedTrack('music', fileName), ...tideTags };
    const files = [slowKettleFile, tideFile];
    const { user, catalog, musicSound } = await openLibraryOnDevice(files, [kitchen]);
    await user.press(screen.getByRole('tab', { name: 'Playlists' }));
    await user.press(await screen.findByRole('button', { name: 'Play Kitchen' }));
    await user.press(await screen.findByRole('button', { name: 'Pause the music' }));

    await saveFinishedScan(catalog, [tideFile], '2026-12-02T08:00:00.000Z');
    await user.press(screen.getByRole('link', { name: /^Kitchen/ }));

    const tracks = within(await screen.findByLabelText('Tracks in this playlist'));
    const gray = { color: themeColors.light.mutedForeground };
    await waitFor(() => expect(tracks.getByText('Slow Kettle')).toHaveStyle(gray));
    expect(tracks.getAllByLabelText('File missing')).toHaveLength(1);
    await user.press(tracks.getByRole('button', { name: 'Play Slow Kettle, file missing' }));
    await waitFor(() => expect(musicSound.startedPaths).toEqual(['slow-kettle.mp3', 'tide.mp3']));
  });

  it('names a track whose file is gone when it plays, and marks the track without a scan', async () => {
    const slowKettleTrack = { ...slowKettle, fileName: 'slow-kettle.mp3' };
    const kitchen = toPlaylist('Kitchen', [slowKettleTrack, toTrack('Tide')]);
    const { fileName: tideFileName, ...tide } = toTrack('Tide');
    const tideFile = { ...toScannedTrack('music', tideFileName), ...tide };
    const { user, musicSound } = await openLibraryOnDevice([slowKettleFile, tideFile], [kitchen]);
    await user.press(screen.getByRole('tab', { name: 'Playlists' }));
    await user.press(await screen.findByRole('link', { name: /^Kitchen/ }));
    await user.press(await screen.findByRole('button', { name: 'Play Slow Kettle' }));
    await waitFor(() => expect(musicSound.startedPaths).toEqual(['slow-kettle.mp3']));

    await act(async () => musicSound.report({ type: 'fileGone' }));

    expect(await screen.findByText(/^"Slow Kettle" can't play/)).toBeOnTheScreen();
    const tracks = within(screen.getByLabelText('Tracks in this playlist'));
    expect(await tracks.findByLabelText('File missing')).toBeOnTheScreen();
    const missing = { name: 'Play Slow Kettle, file missing' };
    expect(tracks.getByRole('button', missing)).toBeOnTheScreen();
    expect(musicSound.startedPaths).toEqual(['slow-kettle.mp3', tideFileName]);
  });
});

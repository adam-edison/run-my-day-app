import { act, screen, within } from '@testing-library/react-native';

import {
  getTrackDetail,
  openLibraryOnDevice,
} from '../../_fixtures/music-library/open-track-plays';
import { toScannedTrack } from '../../_fixtures/music-library/scanned-track';
import { saveFinishedScan } from '../../_fixtures/music-library/saved-tracks';
import { toPlaylist } from '../../_fixtures/playlist/test-playlist';

const slowKettle = {
  title: 'Slow Kettle',
  artist: 'Mara Lindqvist',
  album: 'Tides',
  lengthInSeconds: 227,
};

const slowKettleFile = { ...toScannedTrack('music', 'slow-kettle.mp3'), ...slowKettle };

describe('the plays in Track details', () => {
  it('shows 1 play and the day after 30 seconds of a track from the Library', async () => {
    const { user, musicSound } = await openLibraryOnDevice([slowKettleFile]);
    await user.press(screen.getByRole('button', { name: 'Play Slow Kettle' }));
    await act(async () => musicSound.report({ type: 'soundMoved', seconds: 30 }));

    await user.press(screen.getByRole('button', { name: /Slow Kettle.*3:47/ }));

    expect(await getTrackDetail('Plays').findByText('1')).toBeOnTheScreen();
    expect(getTrackDetail('Last played').getByText('Dec 17')).toBeOnTheScreen();
  });

  it('counts the play while Track details of the music that plays is open', async () => {
    const { user, musicSound } = await openLibraryOnDevice([slowKettleFile]);
    await user.press(screen.getByRole('button', { name: 'Play Slow Kettle' }));
    const bar = within(screen.getByLabelText('Music bar'));
    await user.press(bar.getByRole('button', { name: /^Open Track details/ }));
    expect(await getTrackDetail('Plays').findByText('0')).toBeOnTheScreen();
    expect(getTrackDetail('Last played').getByText('None')).toBeOnTheScreen();

    await act(async () => musicSound.report({ type: 'soundMoved', seconds: 30 }));

    expect(await getTrackDetail('Plays').findByText('1')).toBeOnTheScreen();
  });

  it('shows the plays of another device while the details are open', async () => {
    const { user, savePlaylists, deviceData } = await openLibraryOnDevice([slowKettleFile]);
    await user.press(screen.getByRole('button', { name: /Slow Kettle.*3:47/ }));
    expect(await getTrackDetail('Plays').findByText('0')).toBeOnTheScreen();
    const track = { ...slowKettle, fileName: 'slow-kettle.mp3' };

    await act(async () => {
      savePlaylists([], [{ track, playCount: 12345, lastPlayedAt: '2025-03-02T17:00:00.000Z' }]);
      deviceData.notify('copyReplaced');
    });

    expect(await getTrackDetail('Plays').findByText('12,345')).toBeOnTheScreen();
    expect(getTrackDetail('Last played').getByText('Mar 2 2025')).toBeOnTheScreen();
  });

  it('plays a renamed file for its playlist track after a scan, and counts the play', async () => {
    const track = { ...slowKettle, fileName: 'slow-kettle.mp3' };
    const kitchen = toPlaylist('Kitchen', [track]);
    const { user, musicSound, catalog } = await openLibraryOnDevice([slowKettleFile], [kitchen]);
    const renamed = { ...slowKettleFile, path: '07 Slow Kettle.mp3' };

    await saveFinishedScan(catalog, [renamed], '2026-12-02T08:00:00.000Z');
    await user.press(screen.getByRole('tab', { name: 'Playlists' }));
    await user.press(await screen.findByRole('button', { name: 'Play Kitchen' }));
    const bar = within(await screen.findByLabelText('Music bar'));
    await act(async () => musicSound.report({ type: 'soundMoved', seconds: 30 }));

    expect(musicSound.startedPaths).toEqual(['07 Slow Kettle.mp3']);
    await user.press(bar.getByRole('button', { name: /^Open Track details/ }));
    expect(await getTrackDetail('Plays').findByText('1')).toBeOnTheScreen();
  });

  it('opens nothing from the music bar while the file is gone, and the details after it is back', async () => {
    const { user, catalog } = await openLibraryOnDevice([slowKettleFile]);
    await user.press(screen.getByRole('button', { name: 'Play Slow Kettle' }));
    const title = screen.getByRole('button', { name: /^Open Track details, Slow Kettle/ });
    await saveFinishedScan(catalog, [], '2026-12-02T08:00:00.000Z');
    await user.press(title);
    await act(async () => undefined);
    expect(screen.queryByLabelText('Track details')).toBeNull();

    await saveFinishedScan(catalog, [slowKettleFile], '2026-12-03T08:00:00.000Z');
    await user.press(title);

    expect(await getTrackDetail('Album').findByText('Tides')).toBeOnTheScreen();
  });

  it('shows no number when the plays cannot be read, and still shows the other values', async () => {
    const { user, trackPlays } = await openLibraryOnDevice([slowKettleFile]);
    jest.spyOn(trackPlays, 'readFilePlays').mockRejectedValue(new Error('The database is closed.'));

    await user.press(screen.getByRole('button', { name: /Slow Kettle.*3:47/ }));

    expect(await getTrackDetail('Album').findByText('Tides')).toBeOnTheScreen();
    expect(getTrackDetail('Plays').queryByText('0')).toBeNull();
    expect(getTrackDetail('Last played').queryByText('None')).toBeNull();
  });
});

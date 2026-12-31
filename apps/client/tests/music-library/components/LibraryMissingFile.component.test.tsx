import { act, screen, waitFor, within } from '@testing-library/react-native';

import { themeColors } from '../../../src/theme/theme.domain';
import { openLibraryOnDevice } from '../../_fixtures/music-library/open-track-plays';
import { toScannedTrack } from '../../_fixtures/music-library/scanned-track';

const slowKettleFile = { ...toScannedTrack('music', 'slow-kettle.mp3'), title: 'Slow Kettle' };

const tideFile = { ...toScannedTrack('music', 'tide.mp3'), title: 'Tide' };

describe('a track of the Library whose file is gone', () => {
  it('stays in the Library with a warning icon and not in gray after you try to play it, and the next track plays', async () => {
    const { user, musicSound } = await openLibraryOnDevice([slowKettleFile, tideFile]);
    await user.press(await screen.findByRole('button', { name: 'Play Slow Kettle' }));
    await waitFor(() => expect(musicSound.startedPaths).toEqual(['slow-kettle.mp3']));

    await act(async () => musicSound.report({ type: 'fileGone' }));

    expect(await screen.findByText(/^"Slow Kettle" can't play/)).toBeOnTheScreen();
    const tracks = within(screen.getByLabelText('Tracks'));
    expect(await tracks.findAllByLabelText('File missing')).toHaveLength(1);
    const gray = { color: themeColors.light.mutedForeground };
    expect(tracks.getByText('Slow Kettle')).not.toHaveStyle(gray);
    const missing = { name: 'Play Slow Kettle, file missing' };
    expect(tracks.getByRole('button', missing)).toBeOnTheScreen();
    expect(musicSound.startedPaths).toEqual(['slow-kettle.mp3', 'tide.mp3']);
  });

  it('loses its warning icon without a scan when you play it and its file is back', async () => {
    const { user, musicSound } = await openLibraryOnDevice([slowKettleFile, tideFile]);
    await user.press(await screen.findByRole('button', { name: 'Play Slow Kettle' }));
    await waitFor(() => expect(musicSound.startedPaths).toEqual(['slow-kettle.mp3']));
    await act(async () => musicSound.report({ type: 'fileGone' }));
    const tracks = within(screen.getByLabelText('Tracks'));
    expect(await tracks.findAllByLabelText('File missing')).toHaveLength(1);

    await user.press(tracks.getByRole('button', { name: 'Play Slow Kettle, file missing' }));

    await waitFor(() => expect(tracks.queryByLabelText('File missing')).not.toBeOnTheScreen());
    expect(tracks.getByRole('button', { name: 'Pause Slow Kettle' })).toBeOnTheScreen();
  });
});

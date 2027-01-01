import { screen, waitFor } from '@testing-library/react-native';
import { testRouter } from 'expo-router/testing-library';

import { openMusicRun } from '../../_fixtures/music-player/music-run';
import { getMusicBar } from '../../_fixtures/music-player/open-music';

describe('the music of a routine at the name of a step', () => {
  it('pauses, shows a gray play button, and goes on after that', async () => {
    const { musicSound } = await openMusicRun({ announcementMusic: 'pause' });

    await waitFor(() => expect(musicSound.level).toBe(0), { timeout: 2000 });
    const play = await getMusicBar().findByRole('button', { name: 'Play the music' });
    const wasDisabled = play.props.accessibilityState?.disabled;
    await waitFor(() => expect(musicSound.level).toBe(100), { timeout: 6000 });

    expect(wasDisabled).toBe(true);
    expect(await getMusicBar().findByRole('button', { name: 'Pause the music' })).toBeEnabled();
    expect(musicSound.commands).toEqual(['hold', 'release']);
  }, 10_000);

  it('gets lower to the chosen level, and no music button works until the voice ends', async () => {
    const { user, musicSound } = await openMusicRun({ loweredMusicPercent: 25 });

    await waitFor(() => expect(musicSound.level).toBe(25), { timeout: 2000 });
    const buttons = ['Previous track', 'Pause the music', 'Next track'].map(name =>
      getMusicBar().getByRole('button', { name })
    );
    buttons.forEach(button => expect(button).toBeDisabled());
    expect(getMusicBar().getByLabelText('Place in the track')).toBeDisabled();
    await user.press(getMusicBar().getByRole('button', { name: 'Pause the music' }));
    const commandsDuring = [...musicSound.commands];
    await waitFor(() => expect(musicSound.level).toBe(100), { timeout: 6000 });

    expect(commandsDuring).toEqual([]);
    expect(getMusicBar().getByRole('button', { name: 'Next track' })).toBeEnabled();
    expect(getMusicBar().getByLabelText('Place in the track')).toBeEnabled();
  }, 10_000);

  it('grays out the play buttons of the library and of a playlist', async () => {
    const { musicSound } = await openMusicRun({});
    await waitFor(() => expect(musicSound.level).toBe(40), { timeout: 2000 });

    await testRouter.push('/library');
    expect(await screen.findByRole('button', { name: 'Pause Second Cup' })).toBeDisabled();
    await testRouter.push('/playlists');
    expect(await screen.findByRole('button', { name: 'Play Kitchen' })).toBeDisabled();

    await waitFor(
      () => expect(screen.getByRole('button', { name: 'Play Kitchen' })).toBeEnabled(),
      { timeout: 6000 }
    );
  }, 10_000);
});

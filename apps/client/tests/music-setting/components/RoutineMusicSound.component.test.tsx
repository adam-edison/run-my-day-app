import { screen, waitFor } from '@testing-library/react-native';

import { PlaylistApiFake } from '../../_fakes/playlist/playlist-api.fake';
import { openMusicPage } from '../../_fixtures/music-setting/music-page';
import { toTestPlaylist } from '../../_fixtures/playlist/device-playlist';

const lowerRow = { name: 'During announcements, Lower the music' };
const pauseRow = { name: 'During announcements, Pause the music' };

describe('what the music of a routine does during announcements', () => {
  it('gets lower to 40% at first, and does not rewind', async () => {
    await openMusicPage();

    expect(screen.getByRole('button', lowerRow)).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: 'Lower it to, 40 %' })).toBeOnTheScreen();
    expect(screen.getByRole('switch', { name: 'Rewind after announcements' })).not.toBeChecked();
  });

  it('pauses when you choose it, hides the level, and keeps the rewind', async () => {
    const { user, routineApi } = await openMusicPage();

    await user.press(screen.getByRole('button', lowerRow));
    await user.press(await screen.findByText('Pause the music'));

    expect(await screen.findByRole('button', pauseRow)).toBeOnTheScreen();
    expect(screen.queryByText('Lower it to')).toBeNull();
    expect(screen.getByRole('switch', { name: 'Rewind after announcements' })).toBeOnTheScreen();
    await waitFor(() =>
      expect(routineApi.savedRequests.at(-1)).toMatchObject({ announcementMusic: 'pause' })
    );
  });

  it('refuses a level outside 0 to 100, and keeps the old one when you close', async () => {
    const { user, routineApi } = await openMusicPage();
    await user.press(screen.getByRole('button', { name: 'Lower it to, 40 %' }));
    const field = await screen.findByDisplayValue('40');

    for (const text of ['101', '', 'abc']) {
      await user.clear(field);
      await user.type(field, text);
      await user.press(screen.getByRole('button', { name: 'Save' }));
      expect(await screen.findByText('Use a number from 0 to 100.')).toBeOnTheScreen();
    }
    await user.press(screen.getByRole('button', { name: 'Close' }));

    expect(await screen.findByRole('button', { name: 'Lower it to, 40 %' })).toBeOnTheScreen();
    expect(routineApi.savedRequests).toEqual([]);
  });

  it.each(['0', '100'])('saves the level %s', async text => {
    const { user, routineApi } = await openMusicPage();
    await user.press(screen.getByRole('button', { name: 'Lower it to, 40 %' }));
    const field = await screen.findByDisplayValue('40');

    await user.clear(field);
    await user.type(field, text);
    await user.press(screen.getByRole('button', { name: 'Save' }));

    expect(await screen.findByRole('button', { name: `Lower it to, ${text} %` })).toBeOnTheScreen();
    await waitFor(() =>
      expect(routineApi.savedRequests.at(-1)).toMatchObject({ loweredMusicPercent: Number(text) })
    );
  });

  it('saves the rewind', async () => {
    const { user, routineApi } = await openMusicPage();

    await user.press(screen.getByRole('switch', { name: 'Rewind after announcements' }));

    expect(screen.getByRole('switch', { name: 'Rewind after announcements' })).toBeChecked();
    await waitFor(() =>
      expect(routineApi.savedRequests.at(-1)).toMatchObject({ rewindsMusic: true })
    );
  });

  it('stays as it was when you remove the playlist of the routine', async () => {
    const kitchen = toTestPlaylist('Kitchen', []);
    const music = { type: 'playlist' as const, playlistId: kitchen.id };
    const settings = { music, announcementMusic: 'pause' as const };
    const playlistApi = new PlaylistApiFake([kitchen]);
    const { user } = await openMusicPage(settings, { playlistApi });
    expect(screen.getByRole('button', pauseRow)).toBeOnTheScreen();

    await user.press(await screen.findByRole('button', { name: 'Remove Kitchen' }));

    expect(
      await screen.findByRole('button', { name: 'Music, What is already playing' })
    ).toBeOnTheScreen();
    expect(screen.getByRole('button', pauseRow)).toBeOnTheScreen();
  });

  it('shows the three settings of an archived routine, and does not let you change them', async () => {
    await openMusicPage({ isArchived: true });

    expect(screen.getByLabelText('During announcements, Lower the music')).toBeOnTheScreen();
    expect(screen.getByLabelText('Lower it to, 40 %')).toBeOnTheScreen();
    expect(screen.queryByRole('button', lowerRow)).toBeNull();
    expect(screen.queryByRole('button', { name: 'Lower it to, 40 %' })).toBeNull();
    expect(screen.getByRole('switch', { name: 'Rewind after announcements' })).toBeDisabled();
  });
});

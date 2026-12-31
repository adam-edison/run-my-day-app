import { screen, waitFor, within } from '@testing-library/react-native';

import { themeColors } from '../../../src/theme/theme.domain';
import { PlaylistApiFake } from '../../_fakes/playlist/playlist-api.fake';
import { getMusicBar, openMusic } from '../../_fixtures/music-player/open-music';
import { toPlaylist, toTrack } from '../../_fixtures/playlist/test-playlist';

describe('playing a playlist', () => {
  it('plays from the Playlists page without opening the playlist', async () => {
    const kitchen = toPlaylist('Kitchen', [toTrack('Sunday Socks'), toTrack('Second Cup')]);
    const { user, musicSound } = await openMusic('/playlists', {
      titles: ['Second Cup', 'Sunday Socks'],
      playlistApi: new PlaylistApiFake([kitchen]),
    });

    await user.press(await screen.findByRole('button', { name: 'Play Kitchen' }));

    expect(await screen.findByLabelText('Music bar')).toBeOnTheScreen();
    expect(screen).toHavePathname('/playlists');
    expect(musicSound.startedPaths).toEqual(['sunday-socks.mp3']);
  });

  it('plays the pressed track, then the one below it, and pauses with a second press', async () => {
    const tracks = [toTrack('Sunday Socks'), toTrack('Second Cup'), toTrack('First Coffee')];
    const kitchen = toPlaylist('Kitchen', tracks);
    const { user, musicSound, reportSound } = await openMusic(`/playlists/${kitchen.id}`, {
      titles: ['First Coffee', 'Second Cup', 'Sunday Socks'],
      playlistApi: new PlaylistApiFake([kitchen]),
    });

    await user.press(await screen.findByRole('button', { name: 'Play Second Cup' }));
    await user.press(await screen.findByRole('button', { name: 'Pause Second Cup' }));
    expect(musicSound.commands).toEqual(['pause']);
    await user.press(screen.getByRole('button', { name: 'Play Second Cup' }));
    await reportSound({ type: 'soundEnded' });

    expect(musicSound.startedPaths).toEqual(['second-cup.mp3', 'first-coffee.mp3']);
    expect(screen.getByRole('button', { name: 'Pause First Coffee' })).toBeOnTheScreen();
  });

  it('marks only the place that plays when the playlist holds a track twice', async () => {
    const kitchen = toPlaylist('Kitchen', [toTrack('Sunday Socks'), toTrack('Sunday Socks')]);
    const { user, reportSound } = await openMusic(`/playlists/${kitchen.id}`, {
      titles: ['Sunday Socks'],
      playlistApi: new PlaylistApiFake([kitchen]),
    });
    await user.press(await screen.findByRole('button', { name: 'Play Kitchen' }));
    await screen.findByLabelText('Music bar');

    await reportSound({ type: 'soundEnded' });

    const rows = within(screen.getByLabelText('Tracks in this playlist')).getAllByRole('button');
    const names = rows.map(row => row.props.accessibilityLabel);
    expect(names).toEqual(['Play Sunday Socks', 'Pause Sunday Socks']);
  });

  it('selects a pressed track during Select, and keeps the music', async () => {
    const kitchen = toPlaylist('Kitchen', [toTrack('Sunday Socks'), toTrack('Second Cup')]);
    const { user, musicSound } = await openMusic(`/playlists/${kitchen.id}`, {
      titles: ['Second Cup', 'Sunday Socks'],
      playlistApi: new PlaylistApiFake([kitchen]),
    });
    await user.press(await screen.findByRole('button', { name: 'Play Kitchen' }));
    await screen.findByLabelText('Music bar');

    await user.press(screen.getByRole('button', { name: 'Select' }));
    await user.press(screen.getByText('Second Cup'));

    expect(screen.getByRole('checkbox', { name: 'Select Second Cup' })).toBeChecked();
    expect(musicSound.startedPaths).toEqual(['sunday-socks.mp3']);
  });

  it('saves the order Shuffle, and then plays every track once', async () => {
    const tracks = [toTrack('Sunday Socks'), toTrack('Second Cup'), toTrack('First Coffee')];
    const kitchen = toPlaylist('Kitchen', tracks);
    const playlistApi = new PlaylistApiFake([kitchen]);
    const { user, musicSound, reportSound } = await openMusic(`/playlists/${kitchen.id}`, {
      titles: ['First Coffee', 'Second Cup', 'Sunday Socks'],
      playlistApi,
    });

    await user.press(await screen.findByRole('button', { name: 'Order, In order' }));
    await user.press(await screen.findByRole('menuitem', { name: 'Shuffle' }));

    await waitFor(() => expect(playlistApi.savedPlaylists[0]?.order).toBe('shuffle'));
    expect(await screen.findByText('All changes saved')).toBeOnTheScreen();
    await user.press(screen.getByRole('button', { name: 'Play Kitchen' }));
    await screen.findByLabelText('Music bar');
    await reportSound({ type: 'soundEnded' });
    await reportSound({ type: 'soundEnded' });
    await reportSound({ type: 'soundEnded' });
    expect([...musicSound.startedPaths].sort()).toEqual([
      'first-coffee.mp3',
      'second-cup.mp3',
      'sunday-socks.mp3',
    ]);
    expect(screen.queryByLabelText('Music bar')).toBeNull();
  });

  it('keeps the order of an archived playlist fixed, and plays it', async () => {
    const kitchen = { ...toPlaylist('Kitchen', [toTrack('Sunday Socks')]), isArchived: true };
    const { user } = await openMusic(`/playlists/${kitchen.id}`, {
      titles: ['Sunday Socks'],
      playlistApi: new PlaylistApiFake([kitchen]),
    });
    expect(await screen.findByLabelText('Order, In order')).toBeOnTheScreen();
    expect(screen.queryByRole('button', { name: 'Order, In order' })).toBeNull();

    await user.press(screen.getByRole('button', { name: 'Play Kitchen' }));

    await screen.findByLabelText('Music bar');
    expect(getMusicBar().getByText('Sunday Socks')).toBeOnTheScreen();
  });

  it('shows a track without a file in gray, and plays the track below it', async () => {
    const kitchen = toPlaylist('Kitchen', [toTrack('Open Road'), toTrack('Tide')]);
    const { user, musicSound } = await openMusic(`/playlists/${kitchen.id}`, {
      titles: ['Open Road (Live)', 'Tide'],
      playlistApi: new PlaylistApiFake([kitchen]),
    });
    const gray = { color: themeColors.light.mutedForeground };
    await waitFor(() => expect(screen.getByText('Open Road')).toHaveStyle(gray));
    expect(screen.getByText('Tide')).not.toHaveStyle(gray);

    await user.press(screen.getByRole('button', { name: 'Play Open Road, file missing' }));

    await screen.findByLabelText('Music bar');
    expect(musicSound.startedPaths).toEqual(['tide.mp3']);
    expect(screen.getByRole('button', { name: 'Pause Tide' })).toBeOnTheScreen();
  });

  it.each([
    {
      name: 'Empty',
      titles: ['Sunday Socks'],
      tracks: [],
      message: 'This playlist has no tracks.',
    },
    {
      name: 'Elsewhere',
      titles: [],
      tracks: [toTrack('Second Cup')],
      message: 'This device has no music yet. Add a music folder and scan it.',
    },
    {
      name: 'Laptop only',
      titles: ['Sunday Socks'],
      tracks: [toTrack('Second Cup')],
      message: 'None of the tracks of this playlist are on this device.',
    },
  ])('says why the playlist $name does not play', async ({ name, titles, tracks, message }) => {
    const { user } = await openMusic('/playlists', {
      titles,
      playlistApi: new PlaylistApiFake([toPlaylist(name, tracks)]),
    });

    await user.press(await screen.findByRole('button', { name: `Play ${name}` }));

    expect(await screen.findByText(message)).toBeOnTheScreen();
    expect(screen.queryByLabelText('Music bar')).toBeNull();
  });
});

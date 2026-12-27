import { userEvent } from '@testing-library/react-native';
import { screen } from 'expo-router/testing-library';

import { PlaylistApiFake } from '../../_fakes/playlist/playlist-api.fake';
import { chooseInEditorMenu } from '../../_fixtures/form/editor-menu';
import { openMusicScreens } from '../../_fixtures/playlist/playlist-routes';
import { toPlaylist, toTrack } from '../../_fixtures/playlist/test-playlist';

describe('archived playlists', () => {
  it('archives a playlist without a question, and shows it in the archived playlists', async () => {
    const kitchen = toPlaylist('Kitchen', [
      toTrack('Sunday Socks', { lengthInSeconds: 178 }),
      toTrack('Second Cup', { lengthInSeconds: 206 }),
    ]);
    const playlistApi = new PlaylistApiFake([kitchen]);
    await openMusicScreens('/playlists', { playlistApi });
    const user = userEvent.setup();
    await user.press(await screen.findByRole('link', { name: 'Kitchen, 2 tracks' }));
    await screen.findByDisplayValue('Kitchen');

    await chooseInEditorMenu(user, 'Archive playlist');

    expect(await screen.findByText('Archived. Find it in the three-dot menu.')).toBeOnTheScreen();
    expect(screen).toHavePathname('/playlists');
    expect(screen.getByText('No playlists yet.')).toBeOnTheScreen();
    await user.press(await screen.findByRole('link', { name: 'Archived playlists, 1' }));

    expect(screen).toHavePathname('/playlists/archived');
    expect(await screen.findByRole('link', { name: 'Kitchen, 2 tracks, 6 min' })).toBeOnTheScreen();
    expect(playlistApi.savedPlaylists).toMatchObject([{ isArchived: true }]);
  });

  it('opens the archived playlists from the three-dot menu, also when there are none', async () => {
    const playlistApi = new PlaylistApiFake([toPlaylist('Kitchen')]);
    await openMusicScreens('/playlists', { playlistApi });
    const user = userEvent.setup();

    await chooseInEditorMenu(user, 'Archived playlists');

    expect(await screen.findByText('No archived playlists.')).toBeOnTheScreen();
    expect(screen).toHavePathname('/playlists/archived');
  });

  it('shows an archived playlist read-only, and restores it with its tracks', async () => {
    const kitchen = toPlaylist('Kitchen', [toTrack('Sunday Socks')]);
    const playlistApi = new PlaylistApiFake([{ ...kitchen, isArchived: true }]);
    await openMusicScreens('/playlists/archived', { playlistApi });
    const user = userEvent.setup();
    await user.press(await screen.findByRole('link', { name: 'Kitchen, 1 track, 3 min' }));

    expect(await screen.findByText('Archived, read-only')).toBeOnTheScreen();
    expect(screen.queryByDisplayValue('Kitchen')).toBeNull();
    expect(screen.queryByRole('button', { name: 'Select' })).toBeNull();
    expect(screen.queryByRole('button', { name: 'Add tracks' })).toBeNull();
    expect(screen.queryByLabelText('Move Sunday Socks')).toBeNull();
    await chooseInEditorMenu(user, 'Restore playlist');

    expect(await screen.findByText('Restored.')).toBeOnTheScreen();
    expect(screen).toHavePathname('/playlists/archived');
    expect(await screen.findByText('No archived playlists.')).toBeOnTheScreen();
    expect(playlistApi.savedPlaylists).toEqual([kitchen]);
  });

  it('goes back from an archived playlist to the archived playlists, and then to the playlists', async () => {
    const kitchen = { ...toPlaylist('Kitchen', [toTrack('Sunday Socks')]), isArchived: true };
    const playlistApi = new PlaylistApiFake([kitchen]);
    await openMusicScreens('/playlists', { playlistApi });
    const user = userEvent.setup();
    await user.press(await screen.findByRole('link', { name: 'Archived playlists, 1' }));
    await user.press(await screen.findByRole('link', { name: 'Kitchen, 1 track, 3 min' }));
    await screen.findByText('Archived, read-only');

    await user.press(screen.getByRole('button', { name: /^Back/ }));
    expect(screen).toHavePathname('/playlists/archived');
    await user.press(screen.getByRole('button', { name: /^Back/ }));

    expect(screen).toHavePathname('/playlists');
  });
});

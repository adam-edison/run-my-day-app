import { fireEvent, screen, userEvent, within } from '@testing-library/react-native';
import { FlatList } from 'react-native';

import { FailingPlaylistListApiFake } from '../../_fakes/playlist/failing-playlist-list-api.fake';
import { PlaylistApiFake } from '../../_fakes/playlist/playlist-api.fake';
import { giveListItsHeight } from '../../_fixtures/measured-list';
import { openMusicScreens } from '../../_fixtures/playlist/playlist-routes';
import { readPlaylistNames, toPlaylist, toTrack } from '../../_fixtures/playlist/test-playlist';

describe('playlists page', () => {
  it('shows Library, Playlists, and Sounds in the Music tabs, and an empty list', async () => {
    await openMusicScreens('/playlists');

    expect(await screen.findByText('No playlists yet.')).toBeOnTheScreen();
    const tabs = within(screen.getByLabelText('Music pages')).getAllByRole('tab');
    expect(tabs).toHaveLength(3);
    expect(tabs[0]).toHaveAccessibleName('Library');
    expect(tabs[1]).toHaveAccessibleName('Playlists');
    expect(tabs[2]).toHaveAccessibleName('Sounds');
    expect(tabs[1]).toBeSelected();
    expect(screen.getByRole('button', { name: 'Add a playlist' })).toBeOnTheScreen();
    expect(screen.queryByRole('link', { name: /^Archived playlists/ })).toBeNull();
  });

  it('lists the playlists by name with their number of tracks', async () => {
    const kitchen = toPlaylist('Kitchen', [toTrack('Sunday Socks'), toTrack('Second Cup')]);
    const calm = toPlaylist('Calm mornings', [toTrack('First Coffee')]);
    const playlistApi = new PlaylistApiFake([kitchen, calm]);

    await openMusicScreens('/playlists', { playlistApi });

    await screen.findByLabelText('2 playlists');
    expect(readPlaylistNames()).toEqual(['Calm mornings, 1 track', 'Kitchen, 2 tracks']);
  });

  it('keeps the window open for an empty name, and then adds " Kitchen " without its spaces', async () => {
    const playlistApi = new PlaylistApiFake();
    await openMusicScreens('/playlists', { playlistApi });
    const user = userEvent.setup();

    await user.press(await screen.findByRole('button', { name: 'New playlist' }));
    await user.press(screen.getByRole('button', { name: 'Add playlist' }));

    expect(await screen.findByText('Enter a name.')).toBeOnTheScreen();
    await user.type(screen.getByLabelText('Playlist name'), ' Kitchen ');
    await user.press(screen.getByRole('button', { name: 'Add playlist' }));

    expect(await screen.findByRole('link', { name: 'Kitchen, 0 tracks' })).toBeOnTheScreen();
    expect(screen.queryByLabelText('Playlist name')).toBeNull();
    expect(playlistApi.savedPlaylists).toMatchObject([{ name: 'Kitchen', entries: [] }]);
  });

  it('adds a second playlist with the same name', async () => {
    const playlistApi = new PlaylistApiFake([toPlaylist('Kitchen')]);
    await openMusicScreens('/playlists', { playlistApi });
    const user = userEvent.setup();

    await user.press(await screen.findByRole('button', { name: 'New playlist' }));
    await user.type(screen.getByLabelText('Playlist name'), 'Kitchen', { submitEditing: true });

    await screen.findByLabelText('2 playlists');
    expect(readPlaylistNames()).toEqual(['Kitchen, 0 tracks', 'Kitchen, 0 tracks']);
  });

  it('adds three playlists in a row with Enter, and keeps the window open', async () => {
    const playlistApi = new PlaylistApiFake();
    await openMusicScreens('/playlists', { playlistApi });
    const user = userEvent.setup();
    await user.press(await screen.findByRole('button', { name: 'New playlist' }));
    const name = screen.getByLabelText('Playlist name');

    await user.type(name, 'Kitchen', { submitEditing: true });
    expect(await screen.findByText('Added "Kitchen".')).toBeOnTheScreen();
    expect(name).toHaveDisplayValue('');
    await user.type(name, 'Focus', { submitEditing: true });
    expect(await screen.findByText('Added "Focus".')).toBeOnTheScreen();
    await user.type(name, 'Gym', { submitEditing: true });

    expect(await screen.findByText('Added "Gym".')).toBeOnTheScreen();
    expect(name).toHaveDisplayValue('');
    await screen.findByLabelText('3 playlists');
    expect(readPlaylistNames()).toEqual(['Focus, 0 tracks', 'Gym, 0 tracks', 'Kitchen, 0 tracks']);
  });

  it('finds playlists by their name, and hides the archived playlists during a search', async () => {
    const focus = { ...toPlaylist('Focus'), isArchived: true };
    const playlistApi = new PlaylistApiFake([
      toPlaylist('Kitchen'),
      toPlaylist('Calm mornings'),
      focus,
    ]);
    await openMusicScreens('/playlists', { playlistApi });
    const user = userEvent.setup();
    await screen.findByRole('link', { name: 'Archived playlists, 1' });

    await user.press(screen.getByRole('button', { name: 'Search playlists' }));
    await user.type(screen.getByLabelText('Search playlists'), 'calm');

    expect(readPlaylistNames()).toEqual(['Calm mornings, 0 tracks']);
    await user.clear(screen.getByLabelText('Search playlists'));
    await user.type(screen.getByLabelText('Search playlists'), 'xyz');
    expect(screen.getByText('No playlists match.')).toBeOnTheScreen();
    expect(screen.queryByRole('link', { name: 'Archived playlists, 1' })).toBeNull();
  });

  it('shows a load failure, and the empty list after Try again', async () => {
    const playlistApi = new FailingPlaylistListApiFake();
    await openMusicScreens('/playlists', { playlistApi });
    const user = userEvent.setup();

    expect(await screen.findByText('Your playlists could not be loaded.')).toBeOnTheScreen();
    await user.press(screen.getByRole('button', { name: 'Try again' }));

    expect(await screen.findByText('No playlists yet.')).toBeOnTheScreen();
  });

  it('highlights a new playlist, and scrolls to it', async () => {
    const scrollToIndex = jest.spyOn(FlatList.prototype, 'scrollToIndex');
    const playlistApi = new PlaylistApiFake([toPlaylist('Calm mornings'), toPlaylist('Gym')]);
    await openMusicScreens('/playlists', { playlistApi });
    const user = userEvent.setup();

    await screen.findByRole('link', { name: 'Gym, 0 tracks' });
    await giveListItsHeight('Playlists');
    await user.press(screen.getByRole('button', { name: 'New playlist' }));
    await user.type(screen.getByLabelText('Playlist name'), 'Focus', { submitEditing: true });

    const added = await screen.findByRole('link', { name: 'Focus, 0 tracks' });
    const other = screen.getByRole('link', { name: 'Gym, 0 tracks' });
    expect(added.parent).toHaveStyle({ backgroundColor: '#FBEEDB' });
    expect(other.parent).not.toHaveStyle({ backgroundColor: '#FBEEDB' });
    expect(scrollToIndex).toHaveBeenLastCalledWith(expect.objectContaining({ index: 1 }));
    scrollToIndex.mockRestore();
  });

  it('opens the window without the text and the error of the last time', async () => {
    await openMusicScreens('/playlists');
    const user = userEvent.setup();
    await user.press(await screen.findByRole('button', { name: 'New playlist' }));
    await user.type(screen.getByLabelText('Playlist name'), '   ');
    await user.press(screen.getByRole('button', { name: 'Add playlist' }));
    await screen.findByText('Enter a name.');
    await fireEvent(screen.getByLabelText('Playlist name'), 'requestClose');

    await user.press(screen.getByRole('button', { name: 'New playlist' }));

    expect(screen.getByLabelText('Playlist name')).toHaveDisplayValue('');
    expect(screen.queryByText('Enter a name.')).toBeNull();
  });
});

import { screen, userEvent, waitFor, within } from '@testing-library/react-native';

import { MusicCatalogFake } from '../../_fakes/music-library/music-catalog.fake';
import { PlaylistApiFake } from '../../_fakes/playlist/playlist-api.fake';
import { toCatalogTrack } from '../../_fixtures/music-library/catalog-track';
import { openMusicScreens } from '../../_fixtures/playlist/playlist-routes';
import { toPlaylist, toSavedTitles, toTrack } from '../../_fixtures/playlist/test-playlist';

describe('"Add to a playlist" sheet of the Library', () => {
  it('lists the playlists that are not archived, and adds the track to the end of the chosen one', async () => {
    const kettle = toCatalogTrack('a.mp3', { title: 'Slow Kettle' });
    const musicCatalog = new MusicCatalogFake([], [], [kettle]);
    const playlistApi = new PlaylistApiFake([
      toPlaylist('Kitchen', [toTrack('Sunday Socks')]),
      toPlaylist('Calm mornings'),
      { ...toPlaylist('Focus'), isArchived: true },
    ]);
    await openMusicScreens('/library', { playlistApi, musicCatalog });
    const user = userEvent.setup();

    await user.press(await screen.findByRole('button', { name: 'Add Slow Kettle to a playlist' }));
    const list = await screen.findByLabelText('Playlists to choose');
    const choices = within(list).getAllByRole('button');
    expect(choices).toHaveLength(2);
    expect(choices[0]).toHaveAccessibleName('Calm mornings, 0 tracks');
    expect(choices[1]).toHaveAccessibleName('Kitchen, 1 track');
    await user.press(choices[1]!);

    expect(await screen.findByText('Added to Kitchen.')).toBeOnTheScreen();
    expect(screen.queryByLabelText('Playlists to choose')).toBeNull();
    expect(toSavedTitles(playlistApi.savedPlaylists[0])).toEqual(['Sunday Socks', 'Slow Kettle']);
  });

  it('offers a new playlist when there is none, and then adds the track to it', async () => {
    const kettle = toCatalogTrack('a.mp3', { title: 'Slow Kettle' });
    const musicCatalog = new MusicCatalogFake([], [], [kettle]);
    const playlistApi = new PlaylistApiFake();
    await openMusicScreens('/library', { playlistApi, musicCatalog });
    const user = userEvent.setup();

    await user.press(await screen.findByRole('button', { name: 'Add Slow Kettle to a playlist' }));
    expect(await screen.findByText('No playlists yet.')).toBeOnTheScreen();
    await user.press(screen.getByRole('button', { name: 'Add a playlist' }));
    await user.type(screen.getByLabelText('Playlist name'), 'Kitchen', { submitEditing: true });
    await user.press(await screen.findByRole('button', { name: 'Kitchen, 0 tracks' }));

    expect(await screen.findByText('Added to Kitchen.')).toBeOnTheScreen();
    await waitFor(() =>
      expect(toSavedTitles(playlistApi.savedPlaylists[0])).toEqual(['Slow Kettle'])
    );
  });

  it('shows a refusal when the chosen playlist was archived elsewhere', async () => {
    const kettle = toCatalogTrack('a.mp3', { title: 'Slow Kettle' });
    const musicCatalog = new MusicCatalogFake([], [], [kettle]);
    const kitchen = toPlaylist('Kitchen');
    const playlistApi = new PlaylistApiFake([kitchen, toPlaylist('Calm mornings')]);
    await openMusicScreens('/library', { playlistApi, musicCatalog });
    const user = userEvent.setup();
    await user.press(await screen.findByRole('button', { name: 'Add Slow Kettle to a playlist' }));
    const choice = await screen.findByRole('button', { name: 'Kitchen, 0 tracks' });
    await playlistApi.archivePlaylist({ id: kitchen.id });

    await user.press(choice);

    expect(
      await screen.findByText('This playlist was archived elsewhere. Choose another playlist.')
    ).toBeOnTheScreen();
    expect(screen.queryByRole('button', { name: 'Kitchen, 0 tracks' })).toBeNull();
    expect(screen.getByRole('button', { name: 'Calm mornings, 0 tracks' })).toBeOnTheScreen();
  });
});

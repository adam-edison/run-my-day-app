import { screen, userEvent, waitFor, within } from '@testing-library/react-native';

import { MusicCatalogFake } from '../../_fakes/music-library/music-catalog.fake';
import { PlaylistApiFake } from '../../_fakes/playlist/playlist-api.fake';
import { toCatalogTrack } from '../../_fixtures/music-library/catalog-track';
import { openMusicScreens } from '../../_fixtures/playlist/playlist-routes';
import {
  readTrackNames,
  toPlaylist,
  toSavedTitles,
  toTrack,
} from '../../_fixtures/playlist/test-playlist';

describe('"Add tracks" sheet', () => {
  it('adds tracks to the end, also a track that the playlist has already', async () => {
    const socksTags = { title: 'Sunday Socks', artist: 'Lumen Trio', album: 'Daylight' };
    const musicCatalog = new MusicCatalogFake(
      [],
      [],
      [
        toCatalogTrack('set/sunday-socks.mp3', { ...socksTags, lengthInSeconds: 180 }),
        toCatalogTrack('01 - first coffee.mp3'),
      ]
    );
    const kitchen = toPlaylist('Kitchen', [toTrack('Sunday Socks')]);
    const playlistApi = new PlaylistApiFake([kitchen]);
    await openMusicScreens(`/playlists/${kitchen.id}`, { playlistApi, musicCatalog });
    const user = userEvent.setup();

    await user.press(await screen.findByRole('button', { name: 'Add tracks' }));
    const list = await screen.findByLabelText('Tracks to add');
    const buttons = within(list).getAllByRole('button', { name: /^Add / });
    expect(buttons[0]).toHaveAccessibleName('Add First Coffee');
    expect(buttons[1]).toHaveAccessibleName('Add Sunday Socks');
    await user.press(buttons[0]!);
    expect(screen.getByText('Added to Kitchen.')).toBeOnTheScreen();
    await user.press(buttons[1]!);
    await user.press(screen.getAllByRole('button', { name: 'Close' })[0]!);

    expect(readTrackNames()).toEqual(['Sunday Socks', 'First Coffee', 'Sunday Socks']);
    await waitFor(() =>
      expect(toSavedTitles(playlistApi.savedPlaylists[0])).toEqual([
        'Sunday Socks',
        null,
        'Sunday Socks',
      ])
    );
    const [first, , last] = playlistApi.savedPlaylists[0]!.entries;
    expect(last?.track).toEqual(first?.track);
  });

  it.each([
    ['kettle', 'the title'],
    ['ada', 'the artist'],
    ['north room', 'the album'],
  ])('finds a track when "%s" is in %s', async search => {
    const kettle = { title: 'Slow Kettle', artist: 'Ada', album: 'North Room' };
    const musicCatalog = new MusicCatalogFake(
      [],
      [],
      [toCatalogTrack('a.mp3', kettle), toCatalogTrack('b.mp3', { title: 'Green Hour' })]
    );
    const kitchen = toPlaylist('Kitchen');
    const playlistApi = new PlaylistApiFake([kitchen]);
    await openMusicScreens(`/playlists/${kitchen.id}`, { playlistApi, musicCatalog });
    const user = userEvent.setup();
    await user.press(await screen.findByRole('button', { name: 'Add tracks' }));

    await user.type(await screen.findByLabelText('Search tracks'), search);

    expect(screen.getByRole('button', { name: 'Add Slow Kettle' })).toBeOnTheScreen();
    expect(screen.queryByRole('button', { name: 'Add Green Hour' })).toBeNull();
  });

  it('finds nothing for a genre', async () => {
    const kettle = toCatalogTrack('a.mp3', { title: 'Slow Kettle', genres: ['Jazz'] });
    const musicCatalog = new MusicCatalogFake([], [], [kettle]);
    const kitchen = toPlaylist('Kitchen');
    const playlistApi = new PlaylistApiFake([kitchen]);
    await openMusicScreens(`/playlists/${kitchen.id}`, { playlistApi, musicCatalog });
    const user = userEvent.setup();
    await user.press(await screen.findByRole('button', { name: 'Add tracks' }));

    await user.type(await screen.findByLabelText('Search tracks'), 'jazz');

    expect(screen.getByText('No tracks match.')).toBeOnTheScreen();
  });

  it('says that this device has no tracks', async () => {
    const kitchen = toPlaylist('Kitchen');
    const playlistApi = new PlaylistApiFake([kitchen]);
    await openMusicScreens(`/playlists/${kitchen.id}`, { playlistApi });
    const user = userEvent.setup();

    await user.press(await screen.findByRole('button', { name: 'Add tracks' }));

    expect(
      await screen.findByText(
        'No tracks yet. In Settings, open Music library, add a music folder, and scan it.'
      )
    ).toBeOnTheScreen();
  });

  it('finds one track among 12,000 tracks', async () => {
    const tracks = Array.from({ length: 12_000 }, (_, index) =>
      toCatalogTrack(`${index + 1}.mp3`, { title: `Song ${index + 1}` })
    );
    const musicCatalog = new MusicCatalogFake([], [], tracks);
    const kitchen = toPlaylist('Kitchen');
    const playlistApi = new PlaylistApiFake([kitchen]);
    await openMusicScreens(`/playlists/${kitchen.id}`, { playlistApi, musicCatalog });
    const user = userEvent.setup();
    await user.press(await screen.findByRole('button', { name: 'Add tracks' }));

    await user.paste(await screen.findByLabelText('Search tracks'), 'Song 11999');

    const list = screen.getByLabelText('Tracks to add');
    const buttons = within(list).getAllByRole('button');
    expect(buttons).toHaveLength(1);
    expect(buttons[0]).toHaveAccessibleName('Add Song 11999');
  });

  it('keeps "Second Cup" in the playlist after its music folder is removed', async () => {
    const tags = { title: 'Second Cup', artist: 'Lumen Trio', album: null, lengthInSeconds: 206 };
    const secondCup = toCatalogTrack('second-cup.mp3', tags);
    const musicCatalog = new MusicCatalogFake([], [], [secondCup]);
    const kitchen = toPlaylist('Kitchen');
    const playlistApi = new PlaylistApiFake([kitchen]);
    await openMusicScreens(`/playlists/${kitchen.id}`, { playlistApi, musicCatalog });
    const user = userEvent.setup();
    await user.press(await screen.findByRole('button', { name: 'Add tracks' }));
    await user.press(await screen.findByRole('button', { name: 'Add Second Cup' }));
    await user.press(screen.getAllByRole('button', { name: 'Close' })[0]!);
    await waitFor(() =>
      expect(toSavedTitles(playlistApi.savedPlaylists[0])).toEqual(['Second Cup'])
    );

    await musicCatalog.removeFolder(secondCup.folderId);
    await user.press(screen.getByRole('button', { name: 'Back to playlists' }));
    await user.press(await screen.findByRole('link', { name: 'Kitchen, 1 track' }));

    expect(await screen.findByLabelText('Move Second Cup')).toBeOnTheScreen();
    expect(screen.getByText('Lumen Trio, No album')).toBeOnTheScreen();
    expect(screen.getByText('3:26')).toBeOnTheScreen();
    await user.press(screen.getByRole('button', { name: 'Add tracks' }));
    expect(await screen.findByText(/^No tracks yet\. In Settings/)).toBeOnTheScreen();
  });
});

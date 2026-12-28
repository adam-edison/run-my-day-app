import { act, userEvent, within } from '@testing-library/react-native';
import { router } from 'expo-router';
import { screen } from 'expo-router/testing-library';

import { MusicCatalogFake } from '../../_fakes/music-library/music-catalog.fake';
import { PlaylistApiFake } from '../../_fakes/playlist/playlist-api.fake';
import { createAppClientsFake } from '../../_fixtures/app-clients.fake';
import { toCatalogTrack } from '../../_fixtures/music-library/catalog-track';
import { openLibraryWith } from '../../_fixtures/music-library/library-filters';
import { openMusicScreens } from '../../_fixtures/playlist/playlist-routes';
import { toPlaylist, toSavedTitles } from '../../_fixtures/playlist/test-playlist';
import { openTasks } from '../../_fixtures/task/task-routes';

describe('the page of one artist, album, or genre', () => {
  it('shows an artist with a header for each album, and goes back to the list of artists', async () => {
    const artist = 'Mara Lindqvist';
    const user = await openLibraryWith([
      toCatalogTrack('a.mp3', { title: 'Paper Boats', artist, album: 'Quiet Rooms', year: 2022 }),
      toCatalogTrack('b.mp3', { title: 'Low Tide', artist, album: 'Tides', year: 2020 }),
      toCatalogTrack('c.mp3', { title: 'Loose Thread', artist }),
      toCatalogTrack('d.mp3', { title: 'Other', artist: 'Teo Abara' }),
    ]);
    await user.press(screen.getByRole('tab', { name: 'Artists' }));

    await user.press(screen.getByRole('link', { name: /^Mara Lindqvist/ }));

    expect(await screen.findByRole('heading', { name: 'Mara Lindqvist' })).toBeOnTheScreen();
    expect(screen.getByText('Music › Library › Artists')).toBeOnTheScreen();
    expect(screen.getByText('3 tracks, 10 min')).toBeOnTheScreen();
    const list = within(screen.getByLabelText('Mara Lindqvist'));
    expect(list.getAllByText(/^(Tides|Quiet|No album|Low|Paper|Loose|Other)/)).toEqual(
      [
        'Tides, 2020',
        'Low Tide',
        'Quiet Rooms, 2022',
        'Paper Boats',
        'No album',
        'Loose Thread',
      ].map(text => list.getByText(text))
    );
    await user.press(screen.getByRole('button', { name: 'Back' }));
    expect(await screen.findByRole('tab', { name: 'Artists, 2' })).toBeSelected();
  });

  it('shows an artist with one album without a header', async () => {
    const tracks = [toCatalogTrack('a.mp3', { title: 'Go', artist: 'Ada', album: 'Dawn' })];
    const musicCatalog = new MusicCatalogFake([], [], tracks);

    await openTasks(createAppClientsFake({ musicCatalog }), '/library/artist?name=Ada');

    expect(await screen.findByText('1 track, 3 min')).toBeOnTheScreen();
    expect(screen.queryByRole('heading', { name: 'Dawn' })).not.toBeOnTheScreen();
  });

  it('shows the tracks of an album with a slash, a question mark, and a percent sign, in the order of the album', async () => {
    const album = '50% / Off? & More';
    const user = await openLibraryWith([
      toCatalogTrack('a.mp3', { title: 'Second', artist: 'Ada', album, trackNumber: 2 }),
      toCatalogTrack('b.mp3', { title: 'Third', artist: 'Ada', album, trackNumber: 3 }),
      toCatalogTrack('c.mp3', { title: 'Unnumbered', artist: 'Ada', album }),
      toCatalogTrack('d.mp3', { title: 'The first', artist: 'Ada', album, trackNumber: 1 }),
      toCatalogTrack('e.mp3', { title: 'By another artist', artist: 'Zoe', album }),
    ]);
    await user.press(screen.getByRole('tab', { name: 'Albums' }));

    await user.press(screen.getByRole('link', { name: `${album}, Ada, 4 tracks` }));

    expect(await screen.findByRole('heading', { name: album })).toBeOnTheScreen();
    const list = within(screen.getByLabelText(album));
    expect(list.getAllByText(/^(The first|Second|Third|Unnumbered|By another)/)).toEqual(
      ['The first', 'Second', 'Third', 'Unnumbered'].map(text => list.getByText(text))
    );
  });

  it.each([
    { album: '50%50', artist: 'Ada' },
    { album: '100%25 Pure', artist: '%41 Side' },
  ])('opens the album "$album" by "$artist"', async ({ album, artist }) => {
    const user = await openLibraryWith([toCatalogTrack('a.mp3', { title: 'Go', artist, album })]);
    await user.press(screen.getByRole('tab', { name: 'Albums' }));

    await user.press(screen.getByRole('link', { name: `${album}, ${artist}, 1 track` }));

    expect(await screen.findByRole('heading', { name: album })).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: /^Go/ })).toBeOnTheScreen();
  });

  it('shows the tracks with no genre from A to Z', async () => {
    const user = await openLibraryWith([
      toCatalogTrack('a.mp3', { title: 'Zebra' }),
      toCatalogTrack('b.mp3', { title: 'Apple' }),
      toCatalogTrack('c.mp3', { title: 'Jazz Song', genres: ['Jazz'] }),
    ]);
    await user.press(screen.getByRole('tab', { name: 'Genres' }));

    await user.press(screen.getByRole('link', { name: 'No genre, 2 tracks' }));

    const list = within(await screen.findByLabelText('No genre'));
    expect(list.getAllByText(/^(Zebra|Apple|Jazz Song)$/)).toEqual([
      list.getByText('Apple'),
      list.getByText('Zebra'),
    ]);
  });

  it('opens the details of a pressed track', async () => {
    const tracks = [toCatalogTrack('a.mp3', { title: 'Go', genres: ['Jazz'], bpm: 88 })];
    const musicCatalog = new MusicCatalogFake([], [], tracks);
    await openTasks(createAppClientsFake({ musicCatalog }), '/library/genre?name=Jazz');
    const user = userEvent.setup();

    await user.press(await screen.findByRole('button', { name: /^Go/ }));
    const details = within(screen.getByLabelText('Track details'));

    expect(within(details.getByLabelText('BPM')).getByText('88')).toBeOnTheScreen();
  });

  it('adds a track to a playlist from its + button', async () => {
    const tracks = [toCatalogTrack('a.mp3', { title: 'Go', genres: ['Jazz'] })];
    const musicCatalog = new MusicCatalogFake([], [], tracks);
    const playlistApi = new PlaylistApiFake([toPlaylist('Kitchen')]);
    await openMusicScreens('/library/genre?name=Jazz', { playlistApi, musicCatalog });
    const user = userEvent.setup();

    await user.press(await screen.findByRole('button', { name: 'Add Go to a playlist' }));
    await user.press(await screen.findByRole('button', { name: 'Kitchen, 0 tracks' }));

    expect(await screen.findByText('Added to Kitchen.')).toBeOnTheScreen();
    expect(toSavedTitles(playlistApi.savedPlaylists[0])).toEqual(['Go']);
  });

  it('goes back to the Library from an address that was opened directly', async () => {
    const musicCatalog = new MusicCatalogFake([], [], [toCatalogTrack('a.mp3', { artist: 'Ada' })]);
    await openTasks(createAppClientsFake({ musicCatalog }), '/library/artist?name=Ada');
    const user = userEvent.setup();

    await user.press(await screen.findByRole('button', { name: 'Back' }));

    expect(screen).toHavePathname('/library');
  });

  it('says that the library has no tracks for an artist whose music folder was removed', async () => {
    const folder = { id: 'music', name: 'Music', problem: null };
    const tracks = [toCatalogTrack('a.mp3', { title: 'Go', artist: 'Ada' })];
    const musicCatalog = new MusicCatalogFake([folder], [], tracks);
    await openTasks(createAppClientsFake({ musicCatalog }), '/library/artist?name=Ada');
    const user = userEvent.setup();
    expect(await screen.findByText('Go')).toBeOnTheScreen();

    await act(async () => router.push('/settings/music-library'));
    await user.press(await screen.findByRole('button', { name: 'Remove Music' }));
    await user.press(screen.getByRole('button', { name: 'Back' }));

    expect(
      await screen.findByText('The library has no tracks for "Ada" anymore.')
    ).toBeOnTheScreen();
  });

  it.each([
    ['artist', 'The library has no tracks without an artist anymore.'],
    ['genre', 'The library has no tracks without a genre anymore.'],
    ['album?name=Mix&albumArtist=Zoe', 'The library has no tracks for "Mix" by Zoe anymore.'],
  ])('says what the library has no tracks for at /library/%s', async (address, message) => {
    const tags = { artist: 'Ada', album: 'Mix', genres: ['Jazz'] };
    const musicCatalog = new MusicCatalogFake([], [], [toCatalogTrack('a.mp3', tags)]);

    await openTasks(createAppClientsFake({ musicCatalog }), `/library/${address}`);

    expect(await screen.findByText(message)).toBeOnTheScreen();
  });

  it('shows the tracks after a failed load and Try again', async () => {
    const tracks = [toCatalogTrack('a.mp3', { title: 'Go', artist: 'Ada' })];
    const musicCatalog = new MusicCatalogFake([], [], tracks);
    jest.spyOn(musicCatalog, 'listTracks').mockRejectedValueOnce(new Error('The disk is full'));
    await openTasks(createAppClientsFake({ musicCatalog }), '/library/artist?name=Ada');
    const user = userEvent.setup();

    expect(await screen.findByText('Your tracks could not be loaded.')).toBeOnTheScreen();
    await user.press(screen.getByRole('button', { name: 'Try again' }));

    expect(await screen.findByText('Go')).toBeOnTheScreen();
  });
});

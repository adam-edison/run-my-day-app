import { screen } from '@testing-library/react-native';

import { toCatalogTrack } from '../../_fixtures/music-library/catalog-track';
import { addFilter, openLibraryWith } from '../../_fixtures/music-library/library-filters';
import { readLinkNames } from '../../_fixtures/music-library/library-lists';
import { closeSheet } from '../../_fixtures/task-view/view-tools';

describe('the lists of artists, albums, and genres in the library', () => {
  it('opens with Tracks', async () => {
    await openLibraryWith([toCatalogTrack('a.mp3', { title: 'Slow Kettle' })]);

    expect(screen.getByRole('tab', { name: 'Tracks, 1' })).toBeSelected();
    expect(screen.getByRole('tab', { name: 'Artists' })).not.toBeSelected();
    expect(screen.getByText('Slow Kettle')).toBeOnTheScreen();
  });

  it('lists each artist once from A to Z with its albums and tracks, and "No artist" last', async () => {
    const user = await openLibraryWith([
      toCatalogTrack('a.mp3', { artist: 'Teo Abara', album: 'North Room' }),
      toCatalogTrack('b.mp3', { artist: 'Mara Lindqvist', album: 'Tides' }),
      toCatalogTrack('c.mp3', { artist: 'Mara Lindqvist', album: 'Quiet Rooms' }),
      toCatalogTrack('d.mp3', { artist: 'Inés Calder' }),
      toCatalogTrack('e.mp3'),
    ]);

    await user.press(screen.getByRole('tab', { name: 'Artists' }));

    expect(screen.getByRole('tab', { name: 'Artists, 4' })).toBeSelected();
    expect(readLinkNames('Artists')).toEqual([
      'Inés Calder, 1 track',
      'Mara Lindqvist, 2 albums, 2 tracks',
      'Teo Abara, 1 album, 1 track',
      'No artist, 1 track',
    ]);
  });

  it('lists two albums with one name apart, each with its album artist and its year', async () => {
    const user = await openLibraryWith([
      toCatalogTrack('a.mp3', { artist: 'Queen Anne', album: 'Greatest Hits', year: 1981 }),
      toCatalogTrack('b.mp3', { artist: 'Marlow', album: 'Greatest Hits' }),
      toCatalogTrack('c.mp3', { artist: 'Zed', album: 'Mix', albumArtist: 'Various', year: 2020 }),
      toCatalogTrack('d.mp3', { artist: 'Ada', album: 'Mix', albumArtist: 'Various', year: 2020 }),
      toCatalogTrack('e.mp3', { album: 'Untagged' }),
    ]);

    await user.press(screen.getByRole('tab', { name: 'Albums' }));

    expect(readLinkNames('Albums')).toEqual([
      'Greatest Hits, Marlow, 1 track',
      'Greatest Hits, Queen Anne, 1981, 1 track',
      'Mix, Various, 2020, 2 tracks',
      'Untagged, 1 track',
    ]);
  });

  it('counts a track with two genres in both', async () => {
    const user = await openLibraryWith([
      toCatalogTrack('a.mp3', { genres: ['Rock', 'Pop'] }),
      toCatalogTrack('b.mp3', { genres: ['Rock'] }),
      toCatalogTrack('c.mp3'),
    ]);

    await user.press(screen.getByRole('tab', { name: 'Genres' }));

    expect(readLinkNames('Genres')).toEqual([
      'Pop, 1 track',
      'Rock, 2 tracks',
      'No genre, 1 track',
    ]);
  });

  it.each([
    { tab: 'Artists', text: 'LIN', found: 'Lind, 1 album, 1 track', none: 'No artists match.' },
    { tab: 'Albums', text: 'tid', found: 'Tides, Lind, 1 track', none: 'No albums match.' },
    { tab: 'Genres', text: 'TID', found: 'Tidal, 1 track', none: 'No genres match.' },
  ])(
    'finds "$found" for "$text" in $tab, and lists every name again after the search',
    async example => {
      const user = await openLibraryWith([
        toCatalogTrack('a.mp3', { artist: 'Lind', album: 'Tides', genres: ['Tidal'] }),
        toCatalogTrack('b.mp3', { artist: 'Zoe', album: 'Night', genres: ['Jazz'] }),
      ]);
      const search = `Search ${example.tab.toLowerCase()}`;

      await user.press(screen.getByRole('tab', { name: example.tab }));
      await user.press(screen.getByRole('button', { name: search }));
      await user.type(screen.getByLabelText(search), example.text);
      expect(readLinkNames(example.tab)).toEqual([example.found]);
      expect(screen.getByText(`1 of 2 ${example.tab.toLowerCase()}`)).toBeOnTheScreen();
      await user.type(screen.getByLabelText(search), ' polka');
      expect(screen.getByText(example.none)).toBeOnTheScreen();
      await user.press(screen.getByRole('button', { name: 'Close search' }));

      expect(readLinkNames(example.tab)).toHaveLength(2);
    }
  );

  it('has only Music folders in the menu of the artists', async () => {
    const user = await openLibraryWith([toCatalogTrack('a.mp3', { artist: 'Ada' })]);

    await user.press(screen.getByRole('tab', { name: 'Artists' }));
    await user.press(screen.getByRole('button', { name: 'More' }));

    expect(screen.getAllByRole('menuitem')).toHaveLength(1);
    await user.press(screen.getByRole('menuitem', { name: 'Music folders' }));
    expect(await screen.findByRole('heading', { name: 'Music library' })).toBeOnTheScreen();
  });

  it('shows every artist while Tracks has a filter, and keeps the filter for Tracks', async () => {
    const user = await openLibraryWith([
      toCatalogTrack('a.mp3', { title: 'Slow Kettle', artist: 'Ada' }),
      toCatalogTrack('b.mp3', { title: 'Green Hour', artist: 'Zoe' }),
    ]);
    await addFilter(user, 'Title');
    await user.type(screen.getByLabelText('Value'), 'kettle');
    await closeSheet(user);

    await user.press(screen.getByRole('tab', { name: 'Artists' }));
    expect(readLinkNames('Artists')).toEqual(['Ada, 1 track', 'Zoe, 1 track']);
    expect(screen.queryByRole('button', { name: '1 filter' })).not.toBeOnTheScreen();
    await user.press(screen.getByRole('tab', { name: 'Tracks' }));

    expect(screen.getByRole('button', { name: '1 filter' })).toBeOnTheScreen();
    expect(screen.queryByText('Green Hour')).not.toBeOnTheScreen();
  });
});

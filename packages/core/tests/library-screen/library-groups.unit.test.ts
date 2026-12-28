import { describe, expect, it } from 'vitest';

import { toLibraryTracks } from '../../src/library-screen/library-tracks.helpers';
import {
  toFoundGroups,
  toNamedGroups,
  toTrackGroupItems,
  toTrackGroups,
} from '../../src/library-screen/track-groups.helpers';
import { toCatalogTrack } from '../_fixtures/library-screen/library-tracks';

describe('artists, albums, and genres of the library', () => {
  it('lists the albums and the artists of the worked example, and orders an album by its track numbers', () => {
    const tracks = toLibraryTracks([
      toCatalogTrack('a.mp3', {
        title: 'Under Glass',
        artist: 'Queen Anne',
        album: 'Greatest Hits',
        trackNumber: 2,
      }),
      toCatalogTrack('b.mp3', {
        title: 'Old Harbor',
        artist: 'Queen Anne',
        album: 'Greatest Hits',
        trackNumber: 1,
      }),
      toCatalogTrack('c.mp3', { title: 'Blue Door', artist: 'Marlow', album: 'Greatest Hits' }),
      toCatalogTrack('d.mp3', {
        title: 'Snow Day',
        artist: 'Marlow',
        album: 'Winter Mix',
        albumArtist: 'Various Artists',
      }),
      toCatalogTrack('e.mp3', {
        title: 'First Coffee',
        artist: 'Lumen Trio',
        album: 'Winter Mix',
        albumArtist: 'Various Artists',
      }),
      toCatalogTrack('f.mp3', { title: 'Loose Thread', artist: 'Marlow' }),
    ]);

    const albums = toTrackGroups(tracks, 'album');
    const artists = toTrackGroups(tracks, 'artist');

    expect(albums.map(album => [album.name, album.albumArtist, album.tracks.length])).toEqual([
      ['Greatest Hits', 'Marlow', 1],
      ['Greatest Hits', 'Queen Anne', 2],
      ['Winter Mix', 'Various Artists', 2],
      [null, null, 1],
    ]);
    expect(artists.map(artist => [artist.name, artist.tracks.length])).toEqual([
      ['Lumen Trio', 1],
      ['Marlow', 3],
      ['Queen Anne', 2],
    ]);
    expect(albums[1]?.tracks.map(track => track.shownTitle)).toEqual(['Old Harbor', 'Under Glass']);
  });

  it('counts a track with two genres in both, and puts the tracks with no genre last', () => {
    const tracks = toLibraryTracks([
      toCatalogTrack('a.mp3', { genres: ['Rock', 'Pop'] }),
      toCatalogTrack('b.mp3', { genres: ['Rock'] }),
      toCatalogTrack('c.mp3'),
    ]);

    const genres = toTrackGroups(tracks, 'genre');

    expect(genres.map(genre => [genre.name, genre.tracks.length])).toEqual([
      ['Pop', 1],
      ['Rock', 2],
      [null, 1],
    ]);
  });

  it('counts a track once in a genre that its tags name twice with other capital letters', () => {
    const tracks = toLibraryTracks([toCatalogTrack('a.mp3', { genres: ['Hip-Hop', 'Hip-hop'] })]);

    expect(toTrackGroups(tracks, 'genre').map(genre => genre.tracks.length)).toEqual([1]);
  });

  it('joins names that differ only in capital letters under the most common spelling', () => {
    const tracks = toLibraryTracks([
      toCatalogTrack('a.mp3', { artist: 'mara lindqvist', album: 'tides' }),
      toCatalogTrack('b.mp3', { artist: 'Mara Lindqvist', album: 'Tides' }),
      toCatalogTrack('c.mp3', { artist: 'Mara Lindqvist', album: 'Tides' }),
    ]);

    const artists = toTrackGroups(tracks, 'artist');
    const albums = toTrackGroups(tracks, 'album');

    expect(artists.map(artist => [artist.name, artist.albumCount])).toEqual([
      ['Mara Lindqvist', 1],
    ]);
    expect(albums.map(album => [album.name, album.albumArtist])).toEqual([
      ['Tides', 'Mara Lindqvist'],
    ]);
  });

  it('keeps an artist called "No artist" apart from the tracks with no artist', () => {
    const tracks = toLibraryTracks([
      toCatalogTrack('a.mp3', { artist: 'No artist' }),
      toCatalogTrack('b.mp3'),
    ]);

    expect(toTrackGroups(tracks, 'artist').map(artist => artist.name)).toEqual(['No artist', null]);
  });

  it.each([
    [[1999, 2004, 2004, null], 2004],
    [[2010, 1999], 1999],
    [[null], null],
  ])('gives an album with the years %j the year %s', (years, expected) => {
    const tracks = toLibraryTracks(
      years.map((year, index) => toCatalogTrack(`${index}.mp3`, { album: 'Tides', year }))
    );

    expect(toTrackGroups(tracks, 'album').map(album => album.year)).toEqual([expected]);
  });

  it('orders an album by disc and track, counts no disc as disc 1, and ends with the tracks without a number by title', () => {
    const tracks = toLibraryTracks([
      toCatalogTrack('a.mp3', { album: 'Tides', title: 'Zebra' }),
      toCatalogTrack('b.mp3', { album: 'Tides', title: 'Apple', discNumber: 2 }),
      toCatalogTrack('c.mp3', { album: 'Tides', title: '2-1', discNumber: 2, trackNumber: 1 }),
      toCatalogTrack('d.mp3', { album: 'Tides', title: '1-10', trackNumber: 10 }),
      toCatalogTrack('e.mp3', { album: 'Tides', title: '1-9', discNumber: 1, trackNumber: 9 }),
    ]);

    const [tides] = toTrackGroups(tracks, 'album');

    expect(tides?.tracks.map(track => track.shownTitle)).toEqual([
      '1-9',
      '1-10',
      '2-1',
      'Apple',
      'Zebra',
    ]);
  });

  it('orders the tracks with no album by title, and not by track number', () => {
    const tracks = toLibraryTracks([
      toCatalogTrack('a.mp3', { title: 'Zebra', trackNumber: 1 }),
      toCatalogTrack('b.mp3', { title: 'Apple', trackNumber: 2 }),
    ]);

    const [noAlbum] = toTrackGroups(tracks, 'album');

    expect(noAlbum?.tracks.map(track => track.shownTitle)).toEqual(['Apple', 'Zebra']);
  });

  it('shows an artist by album from the oldest, then albums with no year, then the tracks with no album', () => {
    const artist = 'Mara Lindqvist';
    const tracks = toLibraryTracks([
      toCatalogTrack('a.mp3', { artist, title: 'Loose' }),
      toCatalogTrack('b.mp3', { artist, title: 'Undated', album: 'Attic' }),
      toCatalogTrack('c.mp3', { artist, title: 'Paper Boats', album: 'Quiet Rooms', year: 2022 }),
      toCatalogTrack('d.mp3', { artist, title: 'Low Tide', album: 'Tides', year: 2020 }),
      toCatalogTrack('e.mp3', { artist: 'Teo Abara', title: 'Other', album: 'Tides', year: 1990 }),
    ]);
    const artists = toTrackGroups(tracks, 'artist');
    const named = toNamedGroups(artists, { name: artist, albumArtist: null });

    const items = named.flatMap(group => toTrackGroupItems(tracks, 'artist', group));

    expect(
      items.map(item =>
        item.type === 'album' ? [item.name, item.year] : [item.index, item.track.shownTitle]
      )
    ).toEqual([
      ['Tides', 2020],
      [0, 'Low Tide'],
      ['Quiet Rooms', 2022],
      [0, 'Paper Boats'],
      ['Attic', null],
      [0, 'Undated'],
      [null, null],
      [0, 'Loose'],
    ]);
  });

  it('shows an artist with one album and one track with no album without headers', () => {
    const tracks = toLibraryTracks([
      toCatalogTrack('a.mp3', { artist: 'Ada', title: 'Alone' }),
      toCatalogTrack('b.mp3', { artist: 'Ada', title: 'Second', album: 'Dawn', trackNumber: 2 }),
      toCatalogTrack('c.mp3', { artist: 'Ada', title: 'Third', album: 'Dawn', trackNumber: 3 }),
    ]);
    const artists = toTrackGroups(tracks, 'artist');
    const named = toNamedGroups(artists, { name: 'ada', albumArtist: null });

    const items = named.flatMap(group => toTrackGroupItems(tracks, 'artist', group));

    expect(items.map(item => item.type === 'track' && item.track.shownTitle)).toEqual([
      'Second',
      'Third',
      'Alone',
    ]);
  });

  it('finds no artist that no track has', () => {
    const tracks = toLibraryTracks([toCatalogTrack('a.mp3', { artist: 'Ada' })]);
    const artists = toTrackGroups(tracks, 'artist');

    expect(toNamedGroups(artists, { name: 'Zoe', albumArtist: null })).toEqual([]);
  });

  it('finds the names with the text " LIND ", and leaves out the tracks with no artist', () => {
    const tracks = toLibraryTracks([
      toCatalogTrack('a.mp3', { artist: 'Mara Lindqvist' }),
      toCatalogTrack('b.mp3', { artist: 'Teo Abara' }),
      toCatalogTrack('c.mp3'),
    ]);
    const groups = toTrackGroups(tracks, 'artist');

    expect(toFoundGroups(groups, ' LIND ').map(group => group.name)).toEqual(['Mara Lindqvist']);
    expect(toFoundGroups(groups, ' ')).toHaveLength(3);
  });
});

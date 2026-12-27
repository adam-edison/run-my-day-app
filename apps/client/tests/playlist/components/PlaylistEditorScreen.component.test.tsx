import { act, fireEvent, screen, userEvent, waitFor, within } from '@testing-library/react-native';

import { PlaylistApiFake } from '../../_fakes/playlist/playlist-api.fake';
import { openMusicScreens } from '../../_fixtures/playlist/playlist-routes';
import {
  readTrackNames,
  toPlaylist,
  toSavedTitles,
  toTrack,
} from '../../_fixtures/playlist/test-playlist';

afterEach(() => {
  jest.useRealTimers();
});

describe('playlist page', () => {
  it('shows the tracks with their artist, album, and length, and the total length', async () => {
    const untagged = { title: null, artist: null, album: null, fileName: '01 - first coffee.mp3' };
    const kitchen = toPlaylist('Kitchen', [
      toTrack('Sunday Socks', { lengthInSeconds: 178 }),
      toTrack('First Coffee', { ...untagged, lengthInSeconds: 185 }),
    ]);
    const playlistApi = new PlaylistApiFake([kitchen]);

    await openMusicScreens(`/playlists/${kitchen.id}`, { playlistApi });

    const list = await screen.findByLabelText('Tracks in this playlist');
    const texts = within(list)
      .getAllByText(/./)
      .map(text => text.props.children);
    expect(texts).toEqual([
      'Sunday Socks',
      'Lumen Trio, Daylight',
      '2:58',
      'First Coffee',
      'No artist, No album',
      '3:05',
    ]);
    expect(screen.getByText('2 tracks, 6 min')).toBeOnTheScreen();
    expect(screen.getByText('All changes saved')).toBeOnTheScreen();
    expect(screen.getByText('Music › Playlists')).toBeOnTheScreen();
  });

  it('says that an empty playlist has no tracks, and turns Select off', async () => {
    const kitchen = toPlaylist('Kitchen');
    const playlistApi = new PlaylistApiFake([kitchen]);

    await openMusicScreens(`/playlists/${kitchen.id}`, { playlistApi });

    expect(await screen.findByText('No tracks yet.')).toBeOnTheScreen();
    expect(screen.getByText('0 tracks')).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: 'Select' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Add tracks' })).toBeEnabled();
  });

  it('moves a track down with the action on its handle, and saves the new order', async () => {
    const kitchen = toPlaylist('Kitchen', [toTrack('Sunday Socks'), toTrack('Second Cup')]);
    const playlistApi = new PlaylistApiFake([kitchen]);
    await openMusicScreens(`/playlists/${kitchen.id}`, { playlistApi });

    const handle = await screen.findByLabelText('Move Sunday Socks');
    await act(() =>
      fireEvent(handle, 'accessibilityAction', { nativeEvent: { actionName: 'moveDown' } })
    );

    expect(readTrackNames()).toEqual(['Second Cup', 'Sunday Socks']);
    await waitFor(() =>
      expect(toSavedTitles(playlistApi.savedPlaylists[0])).toEqual(['Second Cup', 'Sunday Socks'])
    );
  });

  it('removes one of two equal tracks, and then all tracks', async () => {
    const kitchen = toPlaylist('Kitchen', [
      toTrack('Sunday Socks'),
      toTrack('Second Cup'),
      toTrack('Sunday Socks'),
    ]);
    const playlistApi = new PlaylistApiFake([kitchen]);
    await openMusicScreens(`/playlists/${kitchen.id}`, { playlistApi });
    const user = userEvent.setup();

    await user.press(await screen.findByRole('button', { name: 'Select' }));
    const [firstSocks] = screen.getAllByRole('checkbox', { name: 'Select Sunday Socks' });
    await user.press(firstSocks!);
    expect(screen.getByText('1 selected')).toBeOnTheScreen();
    await user.press(screen.getByRole('button', { name: 'Remove from playlist' }));
    await waitFor(() =>
      expect(playlistApi.savedPlaylists[0]?.entries).toEqual(kitchen.entries.slice(1))
    );
    await user.press(screen.getByRole('button', { name: 'Select all' }));
    await user.press(screen.getByRole('button', { name: 'Remove from playlist' }));
    await user.press(screen.getByRole('button', { name: 'Done' }));

    expect(screen.getByText('No tracks yet.')).toBeOnTheScreen();
    expect(screen.queryByText('0 selected')).toBeNull();
    await waitFor(() => expect(playlistApi.savedPlaylists[0]?.entries).toEqual([]));
  });

  it('saves a new name, and keeps the saved name when the field is empty', async () => {
    jest.useFakeTimers();
    const kitchen = toPlaylist('Kitchen');
    const playlistApi = new PlaylistApiFake([kitchen]);
    await openMusicScreens(`/playlists/${kitchen.id}`, { playlistApi });
    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });
    const name = await screen.findByLabelText('Name');

    await user.type(name, ' radio');
    await act(() => jest.advanceTimersByTimeAsync(1000));
    expect(screen.getByText('All changes saved')).toBeOnTheScreen();
    await user.clear(name);
    await act(() => jest.advanceTimersByTimeAsync(1000));

    expect(screen.getByText('Enter a name.')).toBeOnTheScreen();
    expect(screen.getByText('Not saved. Fix the errors below.')).toBeOnTheScreen();
    expect(playlistApi.savedPlaylists).toMatchObject([{ name: 'Kitchen radio' }]);
  });

  it('says that a playlist could not be found, without Try again', async () => {
    const missingId = '3c9b8d4f-1a2b-4c3d-8e4f-5a6b7c8d9e0f';

    await openMusicScreens(`/playlists/${missingId}`);

    expect(await screen.findByText('This playlist could not be found.')).toBeOnTheScreen();
    expect(screen.queryByRole('button', { name: 'Try again' })).toBeNull();
  });

  it('shows a load failure, and the tracks after Try again', async () => {
    const kitchen = toPlaylist('Kitchen', [toTrack('Sunday Socks')]);
    const playlistApi = new PlaylistApiFake([kitchen]);
    jest
      .spyOn(playlistApi, 'getPlaylist')
      .mockRejectedValueOnce(new Error('The server cannot be reached'));
    await openMusicScreens(`/playlists/${kitchen.id}`, { playlistApi });
    const user = userEvent.setup();

    expect(await screen.findByText('Your playlist could not be loaded.')).toBeOnTheScreen();
    await user.press(screen.getByRole('button', { name: 'Try again' }));

    expect(await screen.findByLabelText('Move Sunday Socks')).toBeOnTheScreen();
  });
});

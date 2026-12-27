import { act, userEvent } from '@testing-library/react-native';
import { screen } from 'expo-router/testing-library';

import { AuthenticationFake } from '../../_fakes/authentication/authentication.fake';
import { SessionFake } from '../../_fakes/authentication/session.fake';
import { PlaylistApiFake } from '../../_fakes/playlist/playlist-api.fake';
import { createAppClientsFake } from '../../_fixtures/app-clients.fake';
import { openSignedInScreens } from '../../_fixtures/authentication/app-routes';
import { toPlaylist } from '../../_fixtures/playlist/test-playlist';

beforeEach(() => {
  jest.useFakeTimers();
});

afterEach(() => {
  jest.useRealTimers();
});

describe('playlists while the session expires', () => {
  it('keeps the typed name of a new playlist after signing in again', async () => {
    const credentials = { email: 'ada@example.com', password: 'a-long-test-password' };
    const authentication = new AuthenticationFake([credentials]);
    const session = new SessionFake('signed-in');
    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });
    await openSignedInScreens(createAppClientsFake({ authentication, session }), '/playlists');
    await user.press(await screen.findByRole('button', { name: 'New playlist' }));
    await user.type(screen.getByLabelText('Playlist name'), 'Kitchen');

    await act(async () => session.publish('signed-out'));
    await user.type(await screen.findByLabelText('Email'), credentials.email);
    await user.type(screen.getByLabelText('Password'), credentials.password);
    await user.press(screen.getByRole('button', { name: 'Sign in' }));
    await act(async () => session.publish('signed-in'));

    expect(await screen.findByLabelText('Playlist name')).toHaveDisplayValue('Kitchen');
    expect(screen).toHavePathname('/playlists');
  });

  it('restores the typed name of an open playlist after signing in again, and saves it', async () => {
    const credentials = { email: 'ada@example.com', password: 'a-long-test-password' };
    const authentication = new AuthenticationFake([credentials]);
    const session = new SessionFake('signed-in');
    const kitchen = toPlaylist('Kitchen');
    const playlistApi = new PlaylistApiFake([kitchen]);
    const clients = createAppClientsFake({ authentication, session, playlistApi });
    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });
    await openSignedInScreens(clients, `/playlists/${kitchen.id}`);
    await user.type(await screen.findByDisplayValue('Kitchen'), ' radio');
    expect(playlistApi.savedPlaylists[0]?.name).toBe('Kitchen');

    await act(async () => session.publish('signed-out'));
    await user.type(await screen.findByLabelText('Email'), credentials.email);
    await user.type(screen.getByLabelText('Password'), credentials.password);
    await user.press(screen.getByRole('button', { name: 'Sign in' }));
    await act(async () => session.publish('signed-in'));

    expect(await screen.findByDisplayValue('Kitchen radio')).toBeOnTheScreen();
    await act(() => jest.advanceTimersByTimeAsync(2000));
    expect(playlistApi.savedPlaylists[0]?.name).toBe('Kitchen radio');
  });
});

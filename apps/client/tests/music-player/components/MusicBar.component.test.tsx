import { fireEvent, screen, within } from '@testing-library/react-native';

import { MusicCatalogFake } from '../../_fakes/music-library/music-catalog.fake';
import { MusicSoundFake } from '../../_fakes/music-player/music-sound.fake';
import { toCatalogTrack } from '../../_fixtures/music-library/catalog-track';
import { getMusicBar, openMusic } from '../../_fixtures/music-player/open-music';

describe('the music bar', () => {
  it('shows only while there is music, and pauses and resumes it', async () => {
    const { user, musicSound } = await openMusic('/library', { titles: ['Green Hour'] });
    const play = await screen.findByRole('button', { name: 'Play Green Hour' });
    expect(screen.queryByLabelText('Music bar')).toBeNull();

    await user.press(play);

    expect(getMusicBar().getByText('Green Hour')).toBeOnTheScreen();
    expect(getMusicBar().getByText('Lumen Trio')).toBeOnTheScreen();
    expect(getMusicBar().getByText('3:00')).toBeOnTheScreen();
    await user.press(getMusicBar().getByRole('button', { name: 'Pause the music' }));
    await user.press(getMusicBar().getByRole('button', { name: 'Play the music' }));
    expect(musicSound.commands).toEqual(['pause', 'resume']);
    expect(getMusicBar().getByRole('button', { name: 'Pause the music' })).toBeOnTheScreen();
  });

  it('says "No artist" for a track without one', async () => {
    const musicCatalog = new MusicCatalogFake([], [], [toCatalogTrack('a.mp3', { title: 'Go' })]);
    const { user } = await openMusic('/library', { musicCatalog });

    await user.press(await screen.findByRole('button', { name: 'Play Go' }));

    expect(getMusicBar().getByText('No artist')).toBeOnTheScreen();
  });

  it('goes to the next and the previous track, and away after Next on the last one', async () => {
    const titles = ['First Coffee', 'Green Hour'];
    const { user, musicSound } = await openMusic('/library', { titles });
    await user.press(await screen.findByRole('button', { name: 'Play First Coffee' }));

    await user.press(getMusicBar().getByRole('button', { name: 'Next track' }));
    await user.press(getMusicBar().getByRole('button', { name: 'Previous track' }));
    await user.press(getMusicBar().getByRole('button', { name: 'Next track' }));

    expect(musicSound.startedPaths).toEqual([
      'first-coffee.mp3',
      'green-hour.mp3',
      'first-coffee.mp3',
      'green-hour.mp3',
    ]);
    await user.press(getMusicBar().getByRole('button', { name: 'Next track' }));
    expect(screen.queryByLabelText('Music bar')).toBeNull();
  });

  it('shows a pause that comes from the media controls of the computer', async () => {
    const { user, reportSound } = await openMusic('/library', { titles: ['Green Hour'] });
    await user.press(await screen.findByRole('button', { name: 'Play Green Hour' }));

    await reportSound({ type: 'soundPaused' });

    expect(getMusicBar().getByRole('button', { name: 'Play the music' })).toBeOnTheScreen();
  });

  it('moves the slider with the music, and the music with a drag to the middle', async () => {
    const { user, musicSound, reportSound } = await openMusic('/library', {
      titles: ['Green Hour'],
    });
    await user.press(await screen.findByRole('button', { name: 'Play Green Hour' }));
    await reportSound({ type: 'soundMoved', seconds: 72.4 });
    const slider = getMusicBar().getByRole('slider', { name: 'Place in the track' });
    expect(slider).toHaveAccessibilityValue({ now: 72, max: 180, text: '1:12 of 3:00' });

    await fireEvent(slider, 'layout', { nativeEvent: { layout: { width: 200 } } });
    await fireEvent(slider, 'responderGrant', { nativeEvent: { pageX: 150, locationX: 50 } });
    await fireEvent(slider, 'responderMove', { nativeEvent: { pageX: 180 } });
    expect(getMusicBar().getByText('1:12')).toBeOnTheScreen();
    expect(musicSound.commands).toEqual([]);
    await fireEvent(slider, 'responderRelease', { nativeEvent: { pageX: 200 } });

    expect(getMusicBar().getByText('1:30')).toBeOnTheScreen();
    expect(musicSound.commands).toEqual(['seek']);
  });

  it('moves 5 seconds with one step of the slider, and never before the start', async () => {
    const { user, reportSound } = await openMusic('/library', { titles: ['Green Hour'] });
    await user.press(await screen.findByRole('button', { name: 'Play Green Hour' }));
    await reportSound({ type: 'soundMoved', seconds: 2 });
    const slider = getMusicBar().getByRole('slider', { name: 'Place in the track' });

    await fireEvent(slider, 'accessibilityAction', { nativeEvent: { actionName: 'increment' } });
    const forward = slider.props['aria-valuetext'];
    await fireEvent(slider, 'accessibilityAction', { nativeEvent: { actionName: 'decrement' } });
    await fireEvent(slider, 'accessibilityAction', { nativeEvent: { actionName: 'decrement' } });

    expect(forward).toBe('0:07 of 3:00');
    expect(getMusicBar().getByText('0:00')).toBeOnTheScreen();
  });

  it('opens Now playing with the next five tracks, and plays the pressed one', async () => {
    const titles = ['Ash', 'Birch', 'Cedar', 'Dogwood', 'Elm', 'Fir', 'Ginkgo'];
    const { user, musicSound } = await openMusic('/library', { titles });
    await user.press(await screen.findByRole('button', { name: 'Play Ash' }));

    await user.press(screen.getByRole('button', { name: 'Open Now playing, Ash, Lumen Trio' }));

    const sheet = within(await screen.findByLabelText('Now playing'));
    expect(sheet.getByText('Lumen Trio, Daylight')).toBeOnTheScreen();
    const next = within(sheet.getByLabelText('Next tracks'));
    expect(next.getAllByRole('button').map(row => row.props.accessibilityLabel)).toEqual([
      'Play Birch',
      'Play Cedar',
      'Play Dogwood',
      'Play Elm',
      'Play Fir',
    ]);
    await user.press(next.getByRole('button', { name: 'Play Elm' }));
    expect(musicSound.startedPaths).toEqual(['ash.mp3', 'elm.mp3']);
    expect(sheet.getByRole('button', { name: 'Play Ginkgo' })).toBeOnTheScreen();
    expect(sheet.queryByRole('button', { name: 'Play Cedar' })).toBeNull();
  });

  it('shows the values of the playing track from Now playing', async () => {
    const { user } = await openMusic('/library', { titles: ['Green Hour'] });
    await user.press(await screen.findByRole('button', { name: 'Play Green Hour' }));
    await user.press(screen.getByRole('button', { name: /^Open Now playing/ }));
    const sheet = within(await screen.findByLabelText('Now playing'));

    await user.press(await sheet.findByRole('button', { name: 'Track details', disabled: false }));

    const details = within(await screen.findByLabelText('Track details'));
    expect(within(details.getByLabelText('Title')).getByText('Green Hour')).toBeOnTheScreen();
    expect(within(details.getByLabelText('Length')).getByText('3:00')).toBeOnTheScreen();
  });

  it('says that access is needed when the browser refuses the music folder, and shows no bar', async () => {
    const musicSound = new MusicSoundFake({ type: 'accessRefused' });
    const { user } = await openMusic('/library', { titles: ['Green Hour'], musicSound });

    await user.press(await screen.findByRole('button', { name: 'Play Green Hour' }));

    const message = /^Run My Day needs access to your music folder/;
    expect(screen.getByText(message)).toBeOnTheScreen();
    expect(screen.queryByLabelText('Music bar')).toBeNull();
    await user.press(screen.getByRole('button', { name: 'Close' }));
    expect(screen.queryByText(message)).toBeNull();
  });
});

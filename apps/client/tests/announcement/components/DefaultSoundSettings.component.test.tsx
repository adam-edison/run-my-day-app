import { act, fireEvent, screen, waitFor } from '@testing-library/react-native';

import type { PickedFile } from '../../../src/announcement/default-sound.domain';
import { openDefaultSoundPage } from '../../_fixtures/announcement/default-sound-page';

const doorbell: PickedFile = {
  type: 'sound',
  sound: { name: 'Doorbell.mp3', milliseconds: 6000, bytes: new ArrayBuffer(4) },
};

describe('the default sound on the announcements page', () => {
  it('shows ten sounds with Correct picked, at 100%', async () => {
    await openDefaultSoundPage();

    const names = screen.getAllByRole('radio').map(row => row.props.accessibilityLabel as string);
    expect(names).toEqual([
      'Correct',
      'Toast',
      'Success',
      'Phone',
      'Wine glass',
      'Game chime',
      'Chime',
      'Swift gesture',
      'Emergence',
      'Magic',
    ]);
    expect(screen.getByRole('radio', { name: 'Correct' })).toBeChecked();
    expect(screen.getByText('plays when the voice is unavailable')).toBeOnTheScreen();
    expect(screen.getByLabelText('Volume of the default sound')).toHaveAccessibilityValue({
      now: 100,
    });
  });

  it('picks a sound when you press its name, and plays nothing', async () => {
    const { user, player } = await openDefaultSoundPage();

    await user.press(screen.getByRole('radio', { name: 'Magic' }));

    await waitFor(() => expect(screen.getByRole('radio', { name: 'Magic' })).toBeChecked());
    expect(screen.getByRole('radio', { name: 'Correct' })).not.toBeChecked();
    expect(player.defaultSoundMilliseconds).toBe(4181);
    expect(player.triedSounds).toEqual([]);
  });

  it('only plays a sound when you press its play button', async () => {
    const { user, player } = await openDefaultSoundPage();

    await user.press(screen.getByRole('button', { name: 'Play Toast' }));

    expect(player.triedSounds).toEqual([
      { type: 'app', address: '/sounds/toast.wav', milliseconds: 610 },
    ]);
    expect(screen.getByRole('radio', { name: 'Correct' })).toBeChecked();
  });

  it('sets the volume with the slider, and gives it to the player', async () => {
    const { player } = await openDefaultSoundPage();
    const slider = screen.getByLabelText('Volume of the default sound');

    await act(async () =>
      fireEvent(slider, 'accessibilityAction', { nativeEvent: { actionName: 'decrement' } })
    );

    expect(await screen.findByText('95%')).toBeOnTheScreen();
    await waitFor(() => expect(player.volumes).toEqual({ voice: 100, defaultSound: 95 }));
  });

  it('picks a sound file of your own, and lists it under "Your own sound"', async () => {
    const { user, player } = await openDefaultSoundPage([doorbell]);
    expect(screen.getByText('only on this device')).toBeOnTheScreen();

    await user.press(screen.getByRole('button', { name: 'Choose a file' }));

    expect(await screen.findByRole('radio', { name: 'Doorbell.mp3' })).toBeChecked();
    expect(screen.getByRole('radio', { name: 'Correct' })).not.toBeChecked();
    expect(screen.getByRole('button', { name: 'Choose another file' })).toBeOnTheScreen();
    expect(player.defaultSoundMilliseconds).toBe(6000);
  });

  it('keeps your own sound in the list when you pick one of the ten', async () => {
    const { user } = await openDefaultSoundPage([doorbell]);
    await user.press(screen.getByRole('button', { name: 'Choose a file' }));
    const own = await screen.findByRole('radio', { name: 'Doorbell.mp3' });

    await user.press(screen.getByRole('radio', { name: 'Phone' }));

    await waitFor(() => expect(screen.getByRole('radio', { name: 'Phone' })).toBeChecked());
    expect(own).not.toBeChecked();
  });

  it('says that a file is not a sound, and keeps the sound that was picked', async () => {
    const { user } = await openDefaultSoundPage([{ type: 'notASound' }]);

    await user.press(screen.getByRole('button', { name: 'Choose a file' }));

    expect(
      await screen.findByText('This file is not a sound. Choose another file.')
    ).toBeOnTheScreen();
    expect(screen.getByRole('radio', { name: 'Correct' })).toBeChecked();
    expect(screen.getByRole('button', { name: 'Choose a file' })).toBeOnTheScreen();
  });

  it('changes nothing when you close the list of files', async () => {
    const { user } = await openDefaultSoundPage([null]);

    await user.press(screen.getByRole('button', { name: 'Choose a file' }));

    expect(screen.getAllByRole('radio')).toHaveLength(10);
    expect(screen.getByRole('radio', { name: 'Correct' })).toBeChecked();
  });

  it('shows the sound that another device picked', async () => {
    const { server } = await openDefaultSoundPage();
    await server.defaultSoundApi.saveDefaultSound({ sound: 'chime' });

    await act(async () => server.changeStream.sendSignal({ type: 'changed', area: 'copy' }));

    await waitFor(() => expect(screen.getByRole('radio', { name: 'Chime' })).toBeChecked(), {
      timeout: 4000,
    });
  });
});

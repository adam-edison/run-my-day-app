import { act, fireEvent, screen, waitFor } from '@testing-library/react-native';

import { openDefaultSoundPage } from '../../_fixtures/announcement/default-sound-page';

describe('the volume of the voice on the announcements page', () => {
  it('is 100% until you change it', async () => {
    await openDefaultSoundPage();

    const slider = screen.getByLabelText('Volume of the voice');
    expect(screen.getByText('Voice volume')).toBeOnTheScreen();
    expect(slider).toHaveAccessibilityValue({ min: 0, max: 100, now: 100 });
  });

  it('changes with the slider, reaches the player, and leaves the default sound at 100%', async () => {
    const { player } = await openDefaultSoundPage();
    const slider = screen.getByLabelText('Volume of the voice');

    await act(async () =>
      fireEvent(slider, 'accessibilityAction', { nativeEvent: { actionName: 'decrement' } })
    );

    expect(await screen.findByText('95%')).toBeOnTheScreen();
    await waitFor(() => expect(player.volumes).toEqual({ voice: 95, defaultSound: 100 }));
  });

  it('plays the test sentence when you press the play button', async () => {
    const { user, player } = await openDefaultSoundPage();

    await user.press(screen.getByRole('button', { name: 'Play the voice' }));

    expect(player.triedSounds).toEqual([
      { type: 'testSentence', address: '/sounds/voice-volume.wav' },
    ]);
  });
});

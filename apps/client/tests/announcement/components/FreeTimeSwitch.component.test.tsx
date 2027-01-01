import { screen, waitFor } from '@testing-library/react-native';

import { openDefaultSoundPage } from '../../_fixtures/announcement/default-sound-page';

describe('the free time switch on the announcements page', () => {
  it('is on at first, and shows an example of what you hear', async () => {
    await openDefaultSoundPage();

    expect(await screen.findByRole('switch', { name: 'When free time starts' })).toBeChecked();
    expect(screen.getByText('"Free time until 08:00, then Work"')).toBeOnTheScreen();
  });

  it('turns off when you press it, and sends that to the server', async () => {
    const { user, server } = await openDefaultSoundPage();

    await user.press(await screen.findByRole('switch', { name: 'When free time starts' }));

    await waitFor(() =>
      expect(screen.getByRole('switch', { name: 'When free time starts' })).not.toBeChecked()
    );
    await waitFor(() =>
      expect(server.announcementSettingsApi.settings).toEqual({ announcesFreeTime: false })
    );
  });
});

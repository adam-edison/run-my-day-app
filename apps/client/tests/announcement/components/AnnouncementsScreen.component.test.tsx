import { screen, userEvent, waitFor } from '@testing-library/react-native';

import { AnnouncementPlayerFake } from '../../_fakes/announcement/announcement-player.fake';
import { SpeechTextApiFake } from '../../_fakes/announcement/speech-text-api.fake';
import { VoiceFake } from '../../_fakes/announcement/voice.fake';
import { createAppClientsFake } from '../../_fixtures/app-clients.fake';
import { openSettings } from '../../_fixtures/day-and-time/settings-routes';

describe('announcements page', () => {
  it('shows "140 / 350 MB" while the voice downloads', async () => {
    const { promise } = Promise.withResolvers<void>();
    const voice = new VoiceFake([promise], { loadedBytes: 140_200_000, totalBytes: 349_833_775 });
    await openSettings(createAppClientsFake({ voice }), '/settings/announcements');

    expect(await screen.findByText('140 / 350 MB')).toBeOnTheScreen();
    expect(screen.getByLabelText('Voice download')).toBeOnTheScreen();
    expect(screen.getByText('140 MB')).toBeOnTheScreen();
  });

  it('shows "0 / 3" prepared announcements while the voice downloads', async () => {
    const { promise } = Promise.withResolvers<void>();
    const voice = new VoiceFake([promise], { loadedBytes: 100, totalBytes: 100 });
    const speechTextApi = new SpeechTextApiFake(['Resuming Dishes', 'Dishes']);
    await openSettings(createAppClientsFake({ voice, speechTextApi }), '/settings/announcements');

    expect(await screen.findByText('0 / 3')).toBeOnTheScreen();
    expect(screen.getByLabelText('Prepared announcements')).toBeOnTheScreen();
  });

  it('shows "0 / 3" prepared announcements after a failed download', async () => {
    const voice = new VoiceFake([Promise.reject(new Error('Offline'))]);
    const speechTextApi = new SpeechTextApiFake(['Resuming Dishes', 'Dishes']);
    await openSettings(createAppClientsFake({ voice, speechTextApi }), '/settings/announcements');

    expect(await screen.findByText('Could not download')).toBeOnTheScreen();
    expect(await screen.findByText('0 / 3')).toBeOnTheScreen();
  });

  it('plays the test sentence of the voice after a failed download', async () => {
    const voice = new VoiceFake([Promise.reject(new Error('Offline'))]);
    const announcementPlayer = new AnnouncementPlayerFake();
    const clients = createAppClientsFake({ voice, announcementPlayer });
    await openSettings(clients, '/settings/announcements');
    const user = userEvent.setup();
    expect(await screen.findByText('Could not download')).toBeOnTheScreen();
    expect(await screen.findByText('0 / 1')).toBeOnTheScreen();

    await user.press(await screen.findByRole('button', { name: 'Play the voice' }));

    expect(announcementPlayer.triedSounds).toEqual([
      { type: 'testSentence', address: '/sounds/voice-volume.wav' },
    ]);
  });

  it('says that the download failed, and is ready after "Try again"', async () => {
    const voice = new VoiceFake([Promise.reject(new Error('Offline')), Promise.resolve()]);
    await openSettings(createAppClientsFake({ voice }), '/settings/announcements');
    const user = userEvent.setup();
    expect(await screen.findByText('Could not download')).toBeOnTheScreen();

    await user.press(screen.getByRole('button', { name: 'Download the voice again' }));

    expect(await screen.findByText('Ready, 350 MB')).toBeOnTheScreen();
    expect(screen.queryByText('Could not download')).not.toBeOnTheScreen();
  });

  it('says that a voice on the device could not start, and prepares after "Try again"', async () => {
    const voice = new VoiceFake();
    voice.isStartRefused = true;
    const speechTextApi = new SpeechTextApiFake(['Resuming Dishes', 'Dishes']);
    await openSettings(createAppClientsFake({ voice, speechTextApi }), '/settings/announcements');
    const user = userEvent.setup();
    expect(await screen.findByText('Could not start')).toBeOnTheScreen();
    expect(await screen.findByText('0 / 3')).toBeOnTheScreen();

    voice.isStartRefused = false;
    await user.press(screen.getByRole('button', { name: 'Start the voice again' }));

    expect(await screen.findByText('3 announcements, under 1 MB')).toBeOnTheScreen();
    expect(screen.queryByText('Could not start')).not.toBeOnTheScreen();
  });

  it('counts the prepared announcements, with the one about free time', async () => {
    const speechTextApi = new SpeechTextApiFake([
      'Morning routine',
      'Shower',
      'Morning routine complete',
    ]);
    await openSettings(createAppClientsFake({ speechTextApi }), '/settings/announcements');

    expect(await screen.findByText('4 announcements, under 1 MB')).toBeOnTheScreen();
  });

  it('is listed in the settings as "Announcements" with the state "Ready"', async () => {
    await openSettings(createAppClientsFake());

    const link = await screen.findByRole('link', { name: /Announcements/ });
    await waitFor(() => expect(link).toHaveTextContent(/Ready/));
  });
});

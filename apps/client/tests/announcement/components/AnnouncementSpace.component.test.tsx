import { screen, userEvent } from '@testing-library/react-native';

import { SpaceLimitFake } from '../../_fakes/announcement/space-limit.fake';
import { SpeechTextApiFake } from '../../_fakes/announcement/speech-text-api.fake';
import { VoiceFake } from '../../_fakes/announcement/voice.fake';
import { CalendarApiFake } from '../../_fakes/calendar/calendar-api.fake';
import { createAppClientsFake } from '../../_fixtures/app-clients.fake';
import { openSettings } from '../../_fixtures/day-and-time/settings-routes';

const FULL_NOTE = 'The space is full. The app keeps the announcements that you need first.';

describe('space of the announcements', () => {
  it('shows the space of the voice and the announcements, and a limit of 600 MB', async () => {
    const voice = new VoiceFake();
    voice.fullBytes = 499_999_000;
    const speechTextApi = new SpeechTextApiFake(['Dishes', 'Shower']);
    await openSettings(createAppClientsFake({ voice, speechTextApi }), '/settings/announcements');

    expect(await screen.findByText('3 announcements, under 1 MB')).toBeOnTheScreen();
    expect(screen.getByText('Ready, 500 MB')).toBeOnTheScreen();
    expect(screen.getByText('500 MB')).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: 'Space limit, 600 MB' })).toBeOnTheScreen();
    expect(screen.queryByText(FULL_NOTE)).not.toBeOnTheScreen();
  });

  it('changes the limit by 100 MB with each press, and shows it in GB from 1,000 MB', async () => {
    const spaceLimit = new SpaceLimitFake(900);
    await openSettings(createAppClientsFake({ spaceLimit }), '/settings/announcements');
    const user = userEvent.setup();
    await user.press(await screen.findByRole('button', { name: 'Space limit, 900 MB' }));
    expect(screen.getByText('This browser allows up to 10.7 GB.')).toBeOnTheScreen();

    await user.press(screen.getByRole('button', { name: '100 MB more' }));
    expect(screen.getByDisplayValue('1')).toBeOnTheScreen();
    expect(screen.getByText('GB')).toBeOnTheScreen();
    await user.press(screen.getByRole('button', { name: '100 MB more' }));
    await user.press(screen.getByRole('button', { name: '100 MB more' }));
    await user.press(screen.getByRole('button', { name: '100 MB less' }));
    await user.press(screen.getByRole('button', { name: 'Save' }));

    expect(await screen.findByRole('button', { name: 'Space limit, 1.1 GB' })).toBeOnTheScreen();
    expect(spaceLimit.savedLimit).toBe(1100);
  });

  it('refuses a typed limit that is not a step of 100 MB, and takes the corrected one', async () => {
    const spaceLimit = new SpaceLimitFake();
    await openSettings(createAppClientsFake({ spaceLimit }), '/settings/announcements');
    const user = userEvent.setup();
    await user.press(await screen.findByRole('button', { name: 'Space limit, 600 MB' }));
    const field = screen.getByDisplayValue('600');

    await user.clear(field);
    await user.type(field, '650');
    await user.press(screen.getByRole('button', { name: 'Save' }));
    expect(
      await screen.findByText('Use steps of 100 MB, from 400 MB to 10.7 GB.')
    ).toBeOnTheScreen();
    expect(spaceLimit.savedLimit).toBe(600);
    await user.clear(field);
    await user.type(field, '700');
    await user.press(screen.getByRole('button', { name: 'Save' }));

    expect(await screen.findByRole('button', { name: 'Space limit, 700 MB' })).toBeOnTheScreen();
  });

  it('uses the space that the browser allows when it is lower than your limit', async () => {
    const spaceLimit = new SpaceLimitFake(2000, 1_250_000_000);
    await openSettings(createAppClientsFake({ spaceLimit }), '/settings/announcements');

    expect(await screen.findByRole('button', { name: 'Space limit, 1.2 GB' })).toBeOnTheScreen();
  });

  it('prepares the announcements also when the calendar cannot be read', async () => {
    const calendarApi = new CalendarApiFake();
    calendarApi.failsRead = true;
    const speechTextApi = new SpeechTextApiFake(['Dishes', 'Shower']);
    const clients = createAppClientsFake({ calendarApi, speechTextApi });
    await openSettings(clients, '/settings/announcements');

    expect(
      await screen.findByText('2 announcements, under 1 MB', {}, { timeout: 4000 })
    ).toBeOnTheScreen();
  });

  it('says that the space is full, and prepares the rest after you raise the limit', async () => {
    const voice = new VoiceFake();
    voice.fullBytes = 399_995_000;
    const speechTextApi = new SpeechTextApiFake(['Dishes', 'Shower', 'Squats']);
    const spaceLimit = new SpaceLimitFake(400);
    const clients = createAppClientsFake({ voice, speechTextApi, spaceLimit });
    await openSettings(clients, '/settings/announcements');
    const user = userEvent.setup();
    expect(await screen.findByText('2 of 4, under 1 MB')).toBeOnTheScreen();
    expect(screen.getByText(FULL_NOTE)).toBeOnTheScreen();
    expect(screen.queryByLabelText('Prepared announcements')).not.toBeOnTheScreen();

    await user.press(screen.getByRole('button', { name: 'Space limit, 400 MB' }));
    await user.press(screen.getByRole('button', { name: '100 MB more' }));
    await user.press(screen.getByRole('button', { name: 'Save' }));

    expect(await screen.findByText('4 announcements, under 1 MB')).toBeOnTheScreen();
    expect(screen.queryByText(FULL_NOTE)).not.toBeOnTheScreen();
  });
});

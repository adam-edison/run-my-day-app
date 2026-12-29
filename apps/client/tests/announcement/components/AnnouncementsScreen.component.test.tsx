import { screen, userEvent } from '@testing-library/react-native';

import { VoiceFake } from '../../_fakes/announcement/voice.fake';
import { createAppClientsFake } from '../../_fixtures/app-clients.fake';
import { openSettings } from '../../_fixtures/day-and-time/settings-routes';
import { createRoutineClients, toRoutine, toTask } from '../../_fixtures/routine/routine-editor';

describe('announcements page', () => {
  it('shows "130 / 326 MB" while the voice downloads', async () => {
    const { promise } = Promise.withResolvers<void>();
    const voice = new VoiceFake([promise], { loadedBytes: 130_200_000, totalBytes: 325_532_232 });
    await openSettings(createAppClientsFake({ voice }), '/settings/announcements');

    expect(await screen.findByText('130 / 326 MB')).toBeOnTheScreen();
    expect(screen.getByLabelText('Voice download')).toBeOnTheScreen();
  });

  it('says that the download failed, and is ready after "Try again"', async () => {
    const voice = new VoiceFake([Promise.reject(new Error('Offline')), Promise.resolve()]);
    await openSettings(createAppClientsFake({ voice }), '/settings/announcements');
    const user = userEvent.setup();
    expect(await screen.findByText('Could not download')).toBeOnTheScreen();

    await user.press(screen.getByRole('button', { name: 'Download the voice again' }));

    expect(await screen.findByText('Ready')).toBeOnTheScreen();
    expect(screen.queryByText('Could not download')).not.toBeOnTheScreen();
  });

  it('says that a voice on the device could not start, and prepares after "Try again"', async () => {
    const voice = new VoiceFake();
    voice.isStartRefused = true;
    const dishes = toTask('dishes', 'Dishes', [5]);
    const { clients } = createRoutineClients([], [dishes], { voice });
    await openSettings(clients, '/settings/announcements');
    const user = userEvent.setup();
    expect(await screen.findByText('Could not start')).toBeOnTheScreen();
    expect(screen.getByText('0 / 2')).toBeOnTheScreen();

    voice.isStartRefused = false;
    await user.press(screen.getByRole('button', { name: 'Start the voice again' }));

    expect(await screen.findByText('2 announcements')).toBeOnTheScreen();
    expect(screen.queryByText('Could not start')).not.toBeOnTheScreen();
  });

  it('counts the prepared announcements of every routine and task', async () => {
    const shower = toTask('shower', 'Shower', [10]);
    const dishes = toTask('dishes', 'Dishes', [5]);
    const routine = toRoutine('morning', 'Morning routine', [shower]);
    const { clients } = createRoutineClients([routine], [shower, dishes]);
    await openSettings(clients, '/settings/announcements');

    expect(await screen.findByText('6 announcements')).toBeOnTheScreen();
  });

  it('is listed in the settings as "Announcements" with the state "Ready"', async () => {
    await openSettings(createAppClientsFake());

    expect(await screen.findByRole('link', { name: /Announcements/ })).toHaveTextContent(/Ready/);
  });
});

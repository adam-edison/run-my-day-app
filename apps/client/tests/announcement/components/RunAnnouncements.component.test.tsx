import { act, screen, userEvent, waitFor } from '@testing-library/react-native';

import { AnnouncementPlayerFake } from '../../_fakes/announcement/announcement-player.fake';
import { AnnouncementSettingsApiFake } from '../../_fakes/announcement/announcement-settings-api.fake';
import { SpaceLimitFake } from '../../_fakes/announcement/space-limit.fake';
import { VoiceFake } from '../../_fakes/announcement/voice.fake';
import { SessionFake } from '../../_fakes/authentication/session.fake';
import { openSignedInScreens } from '../../_fixtures/authentication/app-routes';
import { createRoutineClients, toRoutine, toTask } from '../../_fixtures/routine/routine-editor';
import { stopRun } from '../../_fixtures/routine-run/stop-run';
import { openTasks } from '../../_fixtures/task/task-routes';

describe('announcements of a run', () => {
  it('gives the player the announcements of the whole run', async () => {
    const announcementPlayer = new AnnouncementPlayerFake();
    const shower = toTask('shower', 'Shower', [10]);
    const routine = toRoutine('morning', 'Morning routine', [shower]);
    const { clients } = createRoutineClients([routine], [shower], { announcementPlayer });

    await openTasks(clients, '/routines/morning/run');
    await screen.findByRole('button', { name: 'Done' });

    await waitFor(() =>
      expect(announcementPlayer.readTexts()).toEqual([
        'Morning routine',
        'Step 1',
        'Morning routine complete',
      ])
    );
  });

  it('leaves out what is switched off', async () => {
    const announcementPlayer = new AnnouncementPlayerFake();
    const shower = toTask('shower', 'Shower', [10]);
    const [step] = shower.steps;
    const quietTask = { ...shower, steps: [{ ...step!, announcesStart: false }] };
    const routine = {
      ...toRoutine('morning', 'Morning routine', [quietTask]),
      announcesStart: false,
    };
    const { clients } = createRoutineClients([routine], [quietTask], { announcementPlayer });

    await openTasks(clients, '/routines/morning/run');
    await screen.findByRole('button', { name: 'Done' });

    await waitFor(() =>
      expect(announcementPlayer.readTexts()).toEqual(['Morning routine complete'])
    );
  });

  it('leaves only the free time in the plan of the player when you stop the run', async () => {
    const announcementPlayer = new AnnouncementPlayerFake();
    const shower = toTask('shower', 'Shower', [10]);
    const routine = toRoutine('morning', 'Morning routine', [shower]);
    const { clients } = createRoutineClients([routine], [shower], { announcementPlayer });
    const user = userEvent.setup();
    await openTasks(clients, '/routines/morning/run');
    await screen.findByRole('button', { name: 'Done' });

    await stopRun(user, 'Morning routine');

    await waitFor(() =>
      expect(announcementPlayer.readTexts()).toEqual(['Free time for the rest of the day'])
    );
    expect(announcementPlayer.plan).toMatchObject({ nextTexts: [], isRunGoing: false });
  });

  it('empties the plan of the player when you stop the run while the free time switch is off', async () => {
    const announcementPlayer = new AnnouncementPlayerFake();
    const announcementSettingsApi = new AnnouncementSettingsApiFake({ announcesFreeTime: false });
    const shower = toTask('shower', 'Shower', [10]);
    const routine = toRoutine('morning', 'Morning routine', [shower]);
    const { clients } = createRoutineClients([routine], [shower], {
      announcementPlayer,
      announcementSettingsApi,
    });
    const user = userEvent.setup();
    await openTasks(clients, '/routines/morning/run');
    await screen.findByRole('button', { name: 'Done' });

    await stopRun(user, 'Morning routine');

    await waitFor(() =>
      expect(announcementPlayer.plan).toEqual({
        sounds: [],
        nextTexts: [],
        nextSounds: [],
        isRunGoing: false,
      })
    );
  });

  it('says only what is still to come after you sign in again during a run', async () => {
    const announcementPlayer = new AnnouncementPlayerFake();
    const session = new SessionFake('signed-in');
    let now = new Date('2026-12-16T07:00:00.000Z');
    const clock = { now: () => now };
    const shower = toTask('shower', 'Shower', [10]);
    const routine = toRoutine('morning', 'Morning routine', [shower]);
    const fakes = { announcementPlayer, session, clock };
    const { clients } = createRoutineClients([routine], [shower], fakes);
    await openSignedInScreens(clients, '/routines/morning/run');
    await screen.findByRole('button', { name: 'Done' });
    await waitFor(() => expect(announcementPlayer.readTexts()).toHaveLength(3));

    now = new Date('2026-12-16T07:05:00.000Z');
    await act(async () => session.publish('signed-out'));
    expect(announcementPlayer.readTexts()).toEqual([]);
    await act(async () => session.publish('signed-in'));

    await waitFor(() =>
      expect(announcementPlayer.readTexts()).toEqual(['Morning routine complete'])
    );
  });

  it('shows the download in the "Voice" row, and takes the row away when it ends', async () => {
    const download = Promise.withResolvers<void>();
    const voice = new VoiceFake([download.promise], { loadedBytes: 40, totalBytes: 100 });
    const shower = toTask('shower', 'Shower', [10]);
    const routine = toRoutine('morning', 'Morning routine', [shower]);
    const { clients } = createRoutineClients([routine], [shower], { voice });
    await openTasks(clients, '/routines/morning/run');

    expect(await screen.findByText('Downloading, 40%')).toBeOnTheScreen();
    await act(async () => download.resolve());

    await waitFor(() => expect(screen.queryByText('Voice')).not.toBeOnTheScreen());
  });

  it('shows how many announcements are prepared after the download, until all are', async () => {
    const download = Promise.withResolvers<void>();
    const speech = Promise.withResolvers<void>();
    const voice = new VoiceFake([download.promise], { loadedBytes: 40, totalBytes: 100 });
    voice.speechWait = speech.promise;
    const shower = toTask('shower', 'Shower', [10]);
    const routine = toRoutine('morning', 'Morning routine', [shower]);
    const { clients } = createRoutineClients([routine], [shower], { voice });
    await openTasks(clients, '/routines/morning/run');
    expect(await screen.findByText('Downloading, 40%')).toBeOnTheScreen();

    await act(async () => download.resolve());

    expect(await screen.findByText('0 / 4 prepared')).toBeOnTheScreen();
    await act(async () => speech.resolve());
    await waitFor(() => expect(screen.queryByText('Announcements')).not.toBeOnTheScreen());
  });

  it('takes the "Announcements" row away when the space is full', async () => {
    const speech = Promise.withResolvers<void>();
    const voice = new VoiceFake();
    voice.fullBytes = 399_997_000;
    voice.speechWait = speech.promise;
    const spaceLimit = new SpaceLimitFake(400);
    const shower = toTask('shower', 'Shower', [10]);
    const routine = toRoutine('morning', 'Morning routine', [shower]);
    const { clients } = createRoutineClients([routine], [shower], { voice, spaceLimit });
    await openTasks(clients, '/routines/morning/run');
    expect(await screen.findByText('0 / 4 prepared')).toBeOnTheScreen();

    await act(async () => speech.resolve());

    await waitFor(() => expect(screen.queryByText('Announcements')).not.toBeOnTheScreen());
    expect(voice.spokenTexts).toHaveLength(2);
  });

  it('downloads the voice again with "Try again" in the "Voice" row', async () => {
    const voice = new VoiceFake([Promise.reject(new Error('Offline')), Promise.resolve()]);
    const shower = toTask('shower', 'Shower', [10]);
    const routine = toRoutine('morning', 'Morning routine', [shower]);
    const { clients } = createRoutineClients([routine], [shower], { voice });
    const user = userEvent.setup();
    await openTasks(clients, '/routines/morning/run');
    expect(await screen.findByText('Could not download')).toBeOnTheScreen();

    await user.press(screen.getByRole('button', { name: 'Download the voice again' }));

    await waitFor(() => expect(screen.queryByText('Voice')).not.toBeOnTheScreen());
  });
});

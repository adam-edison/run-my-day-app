import { AnnouncementPlayerFake } from '../../_fakes/announcement/announcement-player.fake';
import { VoiceFake } from '../../_fakes/announcement/voice.fake';
import { CalendarApiFake } from '../../_fakes/calendar/calendar-api.fake';
import { DeviceServerFake } from '../../_fakes/device-data/device-server.fake';
import { timed } from '../../_fixtures/day-timeline/day-pages';
import { openDeviceDatabase } from '../../_fixtures/device-data/device-database';
import {
  noticeCalendarChange,
  openBlockApp,
  toMorningBlock,
} from '../../_fixtures/routine-run/block-run';
import { toMorningRoutine, toRunnableTask } from '../../_fixtures/routine-run/signed-in-run';
import { passSeconds } from '../../_fixtures/routine-run/timed-run';

beforeEach(() => {
  jest.useFakeTimers({ now: new Date('2026-12-28T11:59:00.000Z') });
});

afterEach(() => {
  jest.useRealTimers();
});

describe('the announcements of a block in the app', () => {
  it('gives the player the block that starts at 07:00, also while the voice still downloads', async () => {
    const announcementPlayer = new AnnouncementPlayerFake();
    const voice = new VoiceFake([new Promise<void>(() => undefined)]);
    const makeBed = toRunnableTask(1, 'Make bed');
    const routine = toMorningRoutine([makeBed]);
    const calendar = new CalendarApiFake();
    calendar.events = [timed('Morning', '2026-12-28T12:00', '2026-12-28T13:00')];
    const server = new DeviceServerFake({
      tasks: [makeBed],
      routines: [routine],
      blocks: [toMorningBlock(routine)],
    });
    const database = await openDeviceDatabase();
    const fakes = { announcementPlayer, voice };
    await openBlockApp('/tasks', { server, calendar, database }, fakes);

    await passSeconds(60);

    expect(announcementPlayer.readTexts()).toEqual(
      expect.arrayContaining(['Morning', 'Make bed', 'Morning ended'])
    );
  });

  it('prepares the name of the next block and the title of an event that you add', async () => {
    const voice = new VoiceFake();
    const calendar = new CalendarApiFake();
    calendar.events = [timed('Morning', '2026-12-28T14:00', '2026-12-28T15:00')];
    const server = new DeviceServerFake({ blocks: [toMorningBlock(toMorningRoutine([]))] });
    const database = await openDeviceDatabase();
    await openBlockApp('/tasks', { server, calendar, database }, { voice });
    await passSeconds(1);
    const preparedAtFirst = [...voice.spokenTexts];

    await noticeCalendarChange({ server, calendar }, [
      timed('Dentist', '2026-12-28T13:00', '2026-12-28T13:30'),
      ...calendar.events,
    ]);
    await passSeconds(1);

    expect(preparedAtFirst).toContain('Morning');
    expect(preparedAtFirst.join()).not.toContain('Dentist');
    expect(voice.spokenTexts.join()).toContain('then Dentist');
  });
});

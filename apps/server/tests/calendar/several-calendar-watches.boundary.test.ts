import { describe, expect, it } from 'vitest';

import {
  chooseBlocksCalendars,
  connectCalendar,
  createCalendarApp,
  createCalendarContainer,
  PUSH_SETTINGS,
  signUpCalendarUser,
  startGoogleServiceFake,
} from '../_fixtures/calendar/calendar-app';

describe('Watches of several blocks calendars with PostgreSQL and a fake Google service', () => {
  it('watches each chosen calendar, and stops only the watch of a removed one', async () => {
    const google = await startGoogleServiceFake();
    const app = createCalendarApp(google, { googleSettings: PUSH_SETTINGS });
    const { agent } = await signUpCalendarUser(app, '198.51.100.71');
    google.calendarList.calendars = [
      { id: 'family-id', summary: 'Family' },
      { id: 'workouts-id', summary: 'Workouts' },
    ];
    await connectCalendar(agent);

    await chooseBlocksCalendars(agent, ['family-id', 'workouts-id']);
    const watchedIds = google.calendarWatch.startedChannels.map(channel => channel.calendarId);
    const stoppedBefore = [...google.calendarWatch.stoppedChannelIds];
    await chooseBlocksCalendars(agent, ['workouts-id']);
    const familyChannel = google.calendarWatch.startedChannels.find(
      channel => channel.calendarId === 'family-id'
    );

    expect(watchedIds).toEqual(['family-id', 'workouts-id']);
    expect(stoppedBefore).toEqual([]);
    expect(google.calendarWatch.startedChannels).toHaveLength(2);
    expect(google.calendarWatch.stoppedChannelIds).toEqual([familyChannel?.channelId]);
  });

  it('watches the other calendars when Google refuses the watch of one, and tries that one again', async () => {
    const google = await startGoogleServiceFake();
    const container = createCalendarContainer(google, { googleSettings: PUSH_SETTINGS });
    const app = container.cradle.appRouter.createApp();
    const { agent, userId } = await signUpCalendarUser(app, '198.51.100.72');
    google.calendarList.calendars = [
      { id: 'family-id', summary: 'Family' },
      { id: 'workouts-id', summary: 'Workouts' },
    ];
    await connectCalendar(agent);

    google.calendarWatch.refusedCalendarIds = ['family-id'];
    await chooseBlocksCalendars(agent, ['family-id', 'workouts-id']);
    const watchedFirst = google.calendarWatch.startedChannels.map(channel => channel.calendarId);
    google.calendarWatch.refusedCalendarIds = [];
    await container.cradle.calendarReadRunner.keepWatchForUser(userId);
    const watchedThen = google.calendarWatch.startedChannels.map(channel => channel.calendarId);

    expect(watchedFirst).toEqual(['workouts-id']);
    expect(watchedThen).toEqual(['workouts-id', 'family-id']);
  });
});

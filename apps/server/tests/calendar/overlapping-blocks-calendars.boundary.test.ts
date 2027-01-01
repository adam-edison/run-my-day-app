import { describe, expect, it } from 'vitest';

import {
  chooseBlocksCalendars,
  connectCalendar,
  createCalendarApp,
  signUpCalendarUser,
  startEventsRead,
  startGoogleServiceFake,
  toEventIds,
  toGoogleEvent,
} from '../_fixtures/calendar/calendar-app';

describe('Events of several blocks calendars with PostgreSQL and a fake Google service', () => {
  it('keeps the events and the last read of a calendar that cannot be read, and reads the others', async () => {
    let now = new Date('2026-12-18T10:42:00Z');
    const google = await startGoogleServiceFake();
    const app = createCalendarApp(google, { clockClient: { now: () => now } });
    const { agent } = await signUpCalendarUser(app, '203.0.113.103');
    google.calendarList.calendars = [
      { id: 'family-id', summary: 'Family' },
      { id: 'workouts-id', summary: 'Workouts' },
    ];
    google.calendarEvents.calendars = [
      {
        calendarId: 'family-id',
        events: [toGoogleEvent('dinner', 'Dinner', '2026-12-19T18:00:00Z/2026-12-19T19:00:00Z')],
      },
      {
        calendarId: 'workouts-id',
        events: [toGoogleEvent('squats', 'Squats', '2026-12-19T18:30:00Z/2026-12-19T19:30:00Z')],
      },
    ];
    await connectCalendar(agent);
    await chooseBlocksCalendars(agent, ['family-id', 'workouts-id']);

    now = new Date('2026-12-18T10:47:00Z');
    google.calendarEvents.failingCalendarIds = ['workouts-id'];
    google.calendarEvents.calendars = [
      {
        calendarId: 'family-id',
        events: [toGoogleEvent('lunch', 'Lunch', '2026-12-19T12:00:00Z/2026-12-19T13:00:00Z')],
      },
      { calendarId: 'workouts-id', events: [] },
    ];
    const read = await startEventsRead(agent);
    const status = await agent.get('/api/settings/calendar');

    expect(toEventIds(read)).toEqual(['lunch', 'squats']);
    expect(read.body.lastReadAt).toBe('2026-12-18T10:42:00.000Z');
    expect(status.body.blocksCalendars).toEqual([
      { id: 'family-id', name: 'Family', lastReadAt: '2026-12-18T10:47:00.000Z' },
      { id: 'workouts-id', name: 'Workouts', lastReadAt: '2026-12-18T10:42:00.000Z' },
    ]);
  });

  it('sends an event that is on two calendars once, from the calendar that was read last', async () => {
    let now = new Date('2026-12-18T10:42:00Z');
    const google = await startGoogleServiceFake();
    const app = createCalendarApp(google, { clockClient: { now: () => now } });
    const { agent } = await signUpCalendarUser(app, '203.0.113.104');
    google.calendarList.calendars = [
      { id: 'family-id', summary: 'Family' },
      { id: 'workouts-id', summary: 'Workouts' },
    ];
    const atSeven = toGoogleEvent('run', 'Run', '2026-12-19T07:00:00Z/2026-12-19T08:00:00Z');
    google.calendarEvents.calendars = [
      { calendarId: 'family-id', events: [atSeven] },
      { calendarId: 'workouts-id', events: [atSeven] },
    ];
    await connectCalendar(agent);
    await chooseBlocksCalendars(agent, ['family-id', 'workouts-id']);
    const sameCopies = await startEventsRead(agent);

    now = new Date('2026-12-18T10:47:00Z');
    google.calendarEvents.failingCalendarIds = ['family-id'];
    const atNine = toGoogleEvent('run', 'Run', '2026-12-19T09:00:00Z/2026-12-19T10:00:00Z');
    google.calendarEvents.calendars = [{ calendarId: 'workouts-id', events: [atNine] }];
    const otherCopies = await startEventsRead(agent);

    now = new Date('2026-12-18T10:52:00Z');
    google.calendarEvents.failingCalendarIds = [];
    google.calendarEvents.calendars = [{ calendarId: 'family-id', events: [atNine] }];
    const oneCopy = await startEventsRead(agent);

    now = new Date('2026-12-18T10:57:00Z');
    google.calendarEvents.calendars = [];
    const noCopy = await startEventsRead(agent);

    expect(toEventIds(sameCopies)).toEqual(['run']);
    expect(otherCopies.body.events).toMatchObject([
      { googleEventId: 'run', startsAt: '2026-12-19T09:00:00.000Z' },
    ]);
    expect(toEventIds(oneCopy)).toEqual(['run']);
    expect(toEventIds(noCopy)).toEqual([]);
  });

  it('follows an event that moves to another calendar, and one that no longer overlaps', async () => {
    const google = await startGoogleServiceFake();
    const app = createCalendarApp(google, {
      clockClient: { now: () => new Date('2026-12-18T10:42:00Z') },
    });
    const { agent } = await signUpCalendarUser(app, '203.0.113.105');
    google.calendarList.calendars = [
      { id: 'family-id', summary: 'Family' },
      { id: 'workouts-id', summary: 'Workouts' },
    ];
    const dinner = toGoogleEvent('dinner', 'Dinner', '2026-12-19T18:00:00Z/2026-12-19T19:00:00Z');
    google.calendarEvents.calendars = [
      { calendarId: 'family-id', events: [dinner] },
      {
        calendarId: 'workouts-id',
        events: [toGoogleEvent('squats', 'Squats', '2026-12-19T18:30:00Z/2026-12-19T19:30:00Z')],
      },
    ];
    await connectCalendar(agent);
    await chooseBlocksCalendars(agent, ['family-id', 'workouts-id']);

    google.calendarEvents.calendars = [
      { calendarId: 'family-id', events: [] },
      {
        calendarId: 'workouts-id',
        events: [
          dinner,
          toGoogleEvent('squats', 'Squats', '2026-12-19T19:00:00Z/2026-12-19T20:00:00Z'),
        ],
      },
    ];
    const read = await startEventsRead(agent);

    expect(read.body.events).toMatchObject([
      { googleEventId: 'dinner', endsAt: '2026-12-19T19:00:00.000Z' },
      { googleEventId: 'squats', startsAt: '2026-12-19T19:00:00.000Z' },
    ]);
  });

  it('reads one day of every calendar with each event once, and fails when one cannot be read', async () => {
    const google = await startGoogleServiceFake();
    const app = createCalendarApp(google, {
      clockClient: { now: () => new Date('2026-12-18T10:42:00Z') },
    });
    const { agent } = await signUpCalendarUser(app, '203.0.113.106');
    google.calendarList.calendars = [
      { id: 'family-id', summary: 'Family' },
      { id: 'workouts-id', summary: 'Workouts' },
    ];
    const run = toGoogleEvent('run', 'Run', '2027-03-25T07:00:00Z/2027-03-25T08:00:00Z');
    google.calendarEvents.calendars = [
      { calendarId: 'family-id', events: [run] },
      {
        calendarId: 'workouts-id',
        events: [
          run,
          toGoogleEvent('squats', 'Squats', '2027-03-25T07:30:00Z/2027-03-25T08:30:00Z'),
        ],
      },
    ];
    await connectCalendar(agent);
    await chooseBlocksCalendars(agent, ['family-id', 'workouts-id']);

    const day = await agent.get('/api/calendar/days/2027-03-25');
    google.calendarEvents.failingCalendarIds = ['workouts-id'];
    const failedDay = await agent.get('/api/calendar/days/2027-03-25');

    expect(toEventIds(day)).toEqual(['run', 'squats']);
    expect(failedDay.status).toBe(502);
  });

  it('uses the copy with a title when another calendar hides the title of the same event', async () => {
    const google = await startGoogleServiceFake();
    const app = createCalendarApp(google, {
      clockClient: { now: () => new Date('2026-12-18T10:42:00Z') },
    });
    const { agent } = await signUpCalendarUser(app, '203.0.113.111');
    google.calendarList.calendars = [
      { id: 'a-shared-id', summary: 'Shared' },
      { id: 'family-id', summary: 'Family' },
    ];
    const run = toGoogleEvent('run', 'Run', '2026-12-19T07:00:00Z/2026-12-19T08:00:00Z');
    google.calendarEvents.calendars = [
      { calendarId: 'a-shared-id', events: [{ id: run.id, start: run.start, end: run.end }] },
      { calendarId: 'family-id', events: [run] },
    ];
    await connectCalendar(agent);

    await chooseBlocksCalendars(agent, ['a-shared-id', 'family-id']);
    const read = await startEventsRead(agent);
    const day = await agent.get('/api/calendar/days/2026-12-19');

    expect(read.body.events).toMatchObject([{ googleEventId: 'run', title: 'Run' }]);
    expect(day.body.events).toMatchObject([{ googleEventId: 'run', title: 'Run' }]);
  });
});

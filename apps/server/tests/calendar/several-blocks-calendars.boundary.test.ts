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

describe('Several blocks calendars with PostgreSQL and a fake Google service', () => {
  it('shows the chosen calendars in the order of the list, and the overlapping events of both', async () => {
    const google = await startGoogleServiceFake();
    const app = createCalendarApp(google, {
      clockClient: { now: () => new Date('2026-12-18T10:42:00Z') },
    });
    const { agent } = await signUpCalendarUser(app, '203.0.113.101');
    google.calendarList.calendars = [
      { id: 'workouts-id', summary: 'Workouts' },
      { id: 'family-id', summary: 'Family' },
      { id: 'work-id', summary: 'Work' },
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

    const choice = await agent
      .put('/api/settings/calendar/blocks-calendars')
      .send({ calendarIds: ['workouts-id', 'family-id', 'workouts-id'] });
    const read = await startEventsRead(agent);

    expect(choice.body.blocksCalendars).toEqual([
      { id: 'family-id', name: 'Family', lastReadAt: '2026-12-18T10:42:00.000Z' },
      { id: 'workouts-id', name: 'Workouts', lastReadAt: '2026-12-18T10:42:00.000Z' },
    ]);
    expect(read.body.events).toEqual([
      {
        kind: 'timed',
        googleEventId: 'dinner',
        title: 'Dinner',
        startsAt: '2026-12-19T18:00:00.000Z',
        endsAt: '2026-12-19T19:00:00.000Z',
      },
      {
        kind: 'timed',
        googleEventId: 'squats',
        title: 'Squats',
        startsAt: '2026-12-19T18:30:00.000Z',
        endsAt: '2026-12-19T19:30:00.000Z',
      },
    ]);
    expect(read.body.blocksCalendarReads).toEqual([
      { id: 'family-id', lastReadAt: '2026-12-18T10:42:00.000Z' },
      { id: 'workouts-id', lastReadAt: '2026-12-18T10:42:00.000Z' },
    ]);
  });

  it('reads only an added calendar, and removes only the events of a removed one', async () => {
    const google = await startGoogleServiceFake();
    const app = createCalendarApp(google, {
      clockClient: { now: () => new Date('2026-12-18T10:42:00Z') },
    });
    const { agent } = await signUpCalendarUser(app, '203.0.113.102');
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
    await chooseBlocksCalendars(agent, ['family-id']);
    google.calendarEvents.requests.length = 0;

    await chooseBlocksCalendars(agent, ['family-id', 'workouts-id']);
    const readAfterAdding = google.calendarEvents.requests.map(({ calendarId }) => calendarId);
    await chooseBlocksCalendars(agent, ['workouts-id']);
    google.calendarEvents.fails = true;
    const withoutFamily = await startEventsRead(agent);
    await chooseBlocksCalendars(agent, []);
    const withoutCalendars = await startEventsRead(agent);

    expect(readAfterAdding).toEqual(['workouts-id']);
    expect(toEventIds(withoutFamily)).toEqual(['squats']);
    expect(withoutCalendars.body).toEqual({
      events: [],
      lastReadAt: null,
      blocksCalendarReads: [],
      daysAhead: 14,
    });
  });

  it('shows the new name of a chosen calendar that is renamed at Google', async () => {
    const google = await startGoogleServiceFake();
    const app = createCalendarApp(google);
    const { agent } = await signUpCalendarUser(app, '203.0.113.109');
    google.calendarList.calendars = [{ id: 'workouts-id', summary: 'Workouts' }];
    await connectCalendar(agent);
    await chooseBlocksCalendars(agent, ['workouts-id']);

    google.calendarList.calendars = [{ id: 'workouts-id', summary: 'Training' }];
    const status = await agent.get('/api/settings/calendar');

    expect(status.body.blocksCalendars).toMatchObject([{ id: 'workouts-id', name: 'Training' }]);
  });

  it('keeps a calendar that is gone from Google last in the list until it is removed', async () => {
    const google = await startGoogleServiceFake();
    const app = createCalendarApp(google);
    const { agent } = await signUpCalendarUser(app, '203.0.113.107');
    google.calendarList.calendars = [
      { id: 'family-id', summary: 'Family' },
      { id: 'workouts-id', summary: 'Workouts' },
    ];
    await connectCalendar(agent);
    await chooseBlocksCalendars(agent, ['family-id']);

    google.calendarList.calendars = [{ id: 'workouts-id', summary: 'Training' }];
    const kept = await agent
      .put('/api/settings/calendar/blocks-calendars')
      .send({ calendarIds: ['family-id', 'workouts-id'] });
    const removed = await agent
      .put('/api/settings/calendar/blocks-calendars')
      .send({ calendarIds: ['workouts-id'] });
    const addedAgain = await agent
      .put('/api/settings/calendar/blocks-calendars')
      .send({ calendarIds: ['workouts-id', 'family-id'] });
    const status = await agent.get('/api/settings/calendar');

    expect(kept.body.blocksCalendars).toMatchObject([
      { id: 'workouts-id', name: 'Training' },
      { id: 'family-id', name: 'Family' },
    ]);
    expect(removed.body.blocksCalendars).toMatchObject([{ id: 'workouts-id' }]);
    expect(addedAgain.status).toBe(404);
    expect(status.body.blocksCalendars).toMatchObject([{ id: 'workouts-id' }]);
  });

  it('stores nothing of a calendar that is removed while its read waits for Google', async () => {
    const google = await startGoogleServiceFake();
    const app = createCalendarApp(google, {
      clockClient: { now: () => new Date('2026-12-18T10:42:00Z') },
    });
    const { agent } = await signUpCalendarUser(app, '203.0.113.108');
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

    const held = google.calendarEvents.holdAnswers(2);
    const earlierRead = startEventsRead(agent);
    await held.arrived;
    await chooseBlocksCalendars(agent, ['family-id']);
    held.release();

    expect(toEventIds(await earlierRead)).toEqual(['dinner']);
  });

  it('sends no last read for all calendars while one of them was never read', async () => {
    const google = await startGoogleServiceFake();
    const app = createCalendarApp(google, {
      clockClient: { now: () => new Date('2026-12-18T10:42:00Z') },
    });
    const { agent } = await signUpCalendarUser(app, '203.0.113.110');
    google.calendarList.calendars = [
      { id: 'family-id', summary: 'Family' },
      { id: 'workouts-id', summary: 'Workouts' },
    ];
    await connectCalendar(agent);
    google.calendarEvents.failingCalendarIds = ['workouts-id'];

    await chooseBlocksCalendars(agent, ['family-id', 'workouts-id']);
    const read = await startEventsRead(agent);

    expect(read.body.lastReadAt).toBeNull();
    expect(read.body.blocksCalendarReads).toEqual([
      { id: 'family-id', lastReadAt: '2026-12-18T10:42:00.000Z' },
      { id: 'workouts-id', lastReadAt: null },
    ]);
  });
});

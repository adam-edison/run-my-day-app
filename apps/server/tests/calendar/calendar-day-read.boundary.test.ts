import { describe, expect, it } from 'vitest';

import {
  connectCalendar,
  createCalendarApp,
  signUpCalendarUser,
  startGoogleServiceFake,
} from '../_fixtures/calendar/calendar-app';

describe('reads of one calendar day with PostgreSQL and a fake Google service', () => {
  it('reads a day outside the read window, and keeps the stored events as they were', async () => {
    const google = await startGoogleServiceFake();
    const clock = { now: () => new Date('2026-12-18T10:42:00Z') };
    const app = createCalendarApp(google, { clockClient: clock });
    const { agent } = await signUpCalendarUser(app, '203.0.113.91');
    google.calendarList.calendars = [{ id: 'blocks-id', summary: 'Blocks', primary: true }];
    await connectCalendar(agent);
    await agent.put('/api/settings/calendar/blocks-calendars').send({ calendarIds: ['blocks-id'] });
    google.calendarEvents.calendars = [
      {
        calendarId: 'blocks-id',
        events: [
          {
            id: 'dentist',
            summary: 'Dentist',
            start: { dateTime: '2027-03-25T10:00:00-04:00' },
            end: { dateTime: '2027-03-25T10:45:00-04:00' },
          },
        ],
      },
    ];
    google.calendarEvents.requests.length = 0;

    const day = await agent.get('/api/calendar/days/2027-03-25');
    const requests = [...google.calendarEvents.requests];
    google.calendarEvents.fails = true;
    const stored = await agent.post('/api/calendar/events/reads').send({});

    expect(day.status).toBe(200);
    expect(day.body).toEqual({
      events: [
        {
          kind: 'timed',
          googleEventId: 'dentist',
          title: 'Dentist',
          startsAt: '2027-03-25T14:00:00.000Z',
          endsAt: '2027-03-25T14:45:00.000Z',
        },
      ],
    });
    expect(requests).toHaveLength(1);
    expect(requests[0]).toMatchObject({
      calendarId: 'blocks-id',
      timeMin: '2027-03-24T00:00:00Z',
      timeMax: '2027-03-28T00:00:00Z',
    });
    expect(stored.body.events).toEqual([]);
  });

  it('answers with an error when Google does not answer, and refuses a bad date', async () => {
    const google = await startGoogleServiceFake();
    const app = createCalendarApp(google);
    const { agent } = await signUpCalendarUser(app, '203.0.113.92');
    google.calendarList.calendars = [{ id: 'blocks-id', summary: 'Blocks', primary: true }];
    await connectCalendar(agent);
    await agent.put('/api/settings/calendar/blocks-calendars').send({ calendarIds: ['blocks-id'] });
    google.calendarEvents.fails = true;

    const failed = await agent.get('/api/calendar/days/2026-12-25');
    const refused = await agent.get('/api/calendar/days/2026-02-31');

    expect(failed.status).toBe(502);
    expect(refused.status).toBe(400);
  });

  it('has no events without a connected calendar', async () => {
    const google = await startGoogleServiceFake();
    const app = createCalendarApp(google);
    const { agent } = await signUpCalendarUser(app, '203.0.113.93');

    const day = await agent.get('/api/calendar/days/2026-12-25');

    expect(day.status).toBe(200);
    expect(day.body).toEqual({ events: [] });
  });
});

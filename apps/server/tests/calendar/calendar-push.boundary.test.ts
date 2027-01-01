import request from 'supertest';
import { describe, expect, it } from 'vitest';

import {
  readSessionCookie,
  sendSignIn,
  sendSignOut,
  sendSignUp,
} from '../_fixtures/authentication/authentication-app';
import {
  chooseBlocksCalendars,
  connectCalendar,
  createCalendarApp,
  createCalendarContainer,
  PUSH_SETTINGS,
  sendChangeReport,
  signUpCalendarUser,
  startGoogleServiceFake,
} from '../_fixtures/calendar/calendar-app';

describe('Google push notifications with PostgreSQL and a fake Google service', () => {
  it('reads the calendar again after Google reports a change', async () => {
    let now = new Date('2026-12-18T10:42:00Z');
    const google = await startGoogleServiceFake();
    const app = createCalendarApp(google, {
      googleSettings: PUSH_SETTINGS,
      clockClient: { now: () => now },
    });
    const { agent } = await signUpCalendarUser(app, '198.51.100.41');
    google.calendarList.calendars = [{ id: 'blocks-id', summary: 'Blocks', primary: true }];
    await connectCalendar(agent);
    await chooseBlocksCalendars(agent, ['blocks-id']);
    const [channel] = google.calendarWatch.startedChannels;

    now = new Date('2026-12-18T10:50:00Z');
    const report = await sendChangeReport(app, {
      channelId: channel?.channelId ?? '',
      channelToken: channel?.channelToken ?? '',
    });

    expect(report.status).toBe(204);
    await expect
      .poll(
        async () => (await agent.get('/api/settings/calendar')).body.blocksCalendars[0].lastReadAt
      )
      .toBe('2026-12-18T10:50:00.000Z');
    expect(google.calendarEvents.requests.map(({ calendarId }) => calendarId)).toEqual([
      'blocks-id',
      'blocks-id',
    ]);
  });

  it("reads nothing after Google's first sync message", async () => {
    const google = await startGoogleServiceFake();
    const container = createCalendarContainer(google, { googleSettings: PUSH_SETTINGS });
    const app = container.cradle.appRouter.createApp();
    const { agent, userId } = await signUpCalendarUser(app, '198.51.100.42');
    google.calendarList.calendars = [{ id: 'blocks-id', summary: 'Blocks', primary: true }];
    await connectCalendar(agent);
    await chooseBlocksCalendars(agent, ['blocks-id']);
    const [channel] = google.calendarWatch.startedChannels;
    google.calendarEvents.requests.length = 0;

    const sync = await sendChangeReport(app, {
      channelId: channel?.channelId ?? '',
      channelToken: channel?.channelToken ?? '',
      state: 'sync',
    });
    await container.cradle.calendarNotificationService.readChangedCalendar(userId);

    expect(sync.status).toBe(204);
    expect(google.calendarEvents.requests).toHaveLength(1);
  });

  it('refuses a notification with a wrong, missing, or borrowed channel token', async () => {
    const google = await startGoogleServiceFake();
    const app = createCalendarApp(google, { googleSettings: PUSH_SETTINGS });
    const alice = await signUpCalendarUser(app, '198.51.100.43');
    const bob = await signUpCalendarUser(app, '198.51.100.44');
    google.calendarList.calendars = [{ id: 'blocks-id', summary: 'Blocks', primary: true }];
    await connectCalendar(alice.agent);
    await chooseBlocksCalendars(alice.agent, ['blocks-id']);
    await connectCalendar(bob.agent);
    await chooseBlocksCalendars(bob.agent, ['blocks-id']);
    const [aliceChannel, bobChannel] = google.calendarWatch.startedChannels;
    const channelId = aliceChannel?.channelId ?? '';
    google.calendarEvents.requests.length = 0;

    const wrong = await sendChangeReport(app, { channelId, channelToken: 'v1.wrong.wrong.wrong' });
    const missing = await request(app)
      .post('/api/calendar/google/notifications')
      .set({ 'X-Goog-Channel-ID': channelId, 'X-Goog-Resource-State': 'exists' });
    const borrowed = await sendChangeReport(app, {
      channelId,
      channelToken: bobChannel?.channelToken ?? '',
    });

    expect([wrong.status, missing.status, borrowed.status]).toEqual([403, 403, 403]);
    expect(google.calendarEvents.requests).toEqual([]);
  });

  it('reads at most twice when many reports arrive during one read', async () => {
    const google = await startGoogleServiceFake();
    const container = createCalendarContainer(google, { googleSettings: PUSH_SETTINGS });
    const app = container.cradle.appRouter.createApp();
    const { agent, userId } = await signUpCalendarUser(app, '198.51.100.48');
    google.calendarList.calendars = [{ id: 'blocks-id', summary: 'Blocks', primary: true }];
    await connectCalendar(agent);
    await chooseBlocksCalendars(agent, ['blocks-id']);
    const { calendarNotificationService } = container.cradle;
    google.calendarEvents.requests.length = 0;

    await Promise.all([
      calendarNotificationService.readChangedCalendar(userId),
      calendarNotificationService.readChangedCalendar(userId),
      calendarNotificationService.readChangedCalendar(userId),
      calendarNotificationService.readChangedCalendar(userId),
    ]);
    const requestsAfterBurst = google.calendarEvents.requests.length;
    await calendarNotificationService.readChangedCalendar(userId);

    expect(requestsAfterBurst).toBe(2);
    expect(google.calendarEvents.requests).toHaveLength(3);
  });

  it('reads nothing after a disconnect', async () => {
    const google = await startGoogleServiceFake();
    const container = createCalendarContainer(google, { googleSettings: PUSH_SETTINGS });
    const app = container.cradle.appRouter.createApp();
    const { agent, userId } = await signUpCalendarUser(app, '198.51.100.49');
    google.calendarList.calendars = [{ id: 'blocks-id', summary: 'Blocks', primary: true }];
    await connectCalendar(agent);
    await chooseBlocksCalendars(agent, ['blocks-id']);
    await agent.delete('/api/settings/calendar/connection');
    google.calendarEvents.requests.length = 0;

    await container.cradle.calendarNotificationService.readChangedCalendar(userId);

    expect(google.calendarEvents.requests).toEqual([]);
  });

  it('reads nothing for a user who signed out on every device', async () => {
    const google = await startGoogleServiceFake();
    const container = createCalendarContainer(google, { googleSettings: PUSH_SETTINGS });
    const app = container.cradle.appRouter.createApp();
    const { agent, cookie, userId } = await signUpCalendarUser(app, '198.51.100.45');
    google.calendarList.calendars = [{ id: 'blocks-id', summary: 'Blocks', primary: true }];
    await connectCalendar(agent);
    await chooseBlocksCalendars(agent, ['blocks-id']);
    const [channel] = google.calendarWatch.startedChannels;
    const signOut = await sendSignOut({ app, cookie, origin: 'http://localhost:3100' });
    google.calendarEvents.requests.length = 0;

    const report = await sendChangeReport(app, {
      channelId: channel?.channelId ?? '',
      channelToken: channel?.channelToken ?? '',
    });
    await container.cradle.calendarNotificationService.readChangedCalendar(userId);

    expect(signOut.status).toBe(200);
    expect(report.status).toBe(204);
    expect(google.calendarEvents.requests).toEqual([]);
  });

  it('reads for a user who signed out on one of two devices', async () => {
    const google = await startGoogleServiceFake();
    const container = createCalendarContainer(google, { googleSettings: PUSH_SETTINGS });
    const app = container.cradle.appRouter.createApp();
    const password = 'a-long-test-password';
    const signUp = { name: 'Ada', email: 'two-devices@example.com', password };
    const phone = await sendSignUp(
      { app, headers: { 'X-Forwarded-For': '198.51.100.47' } },
      signUp
    );
    const userId = String(phone.body.user.id);
    const laptop = await sendSignIn({
      app,
      headers: { 'X-Forwarded-For': '198.51.100.47' },
      email: signUp.email,
      password,
    });
    const laptopAgent = request
      .agent(app)
      .set({ 'X-CSRF-Token': 'orpc', Cookie: readSessionCookie(laptop) });
    google.calendarList.calendars = [{ id: 'blocks-id', summary: 'Blocks', primary: true }];
    await connectCalendar(laptopAgent);
    await chooseBlocksCalendars(laptopAgent, ['blocks-id']);
    await sendSignOut({ app, cookie: readSessionCookie(phone), origin: 'http://localhost:3100' });
    google.calendarEvents.requests.length = 0;

    await container.cradle.calendarNotificationService.readChangedCalendar(userId);

    expect(google.calendarEvents.requests).toMatchObject([{ calendarId: 'blocks-id' }]);
  });

  it('keeps the last good read when the read after a notification fails', async () => {
    let now = new Date('2026-12-18T10:42:00Z');
    const google = await startGoogleServiceFake();
    const container = createCalendarContainer(google, {
      googleSettings: PUSH_SETTINGS,
      clockClient: { now: () => now },
    });
    const app = container.cradle.appRouter.createApp();
    const { agent, userId } = await signUpCalendarUser(app, '198.51.100.46');
    google.calendarList.calendars = [{ id: 'blocks-id', summary: 'Blocks', primary: true }];
    await connectCalendar(agent);
    await chooseBlocksCalendars(agent, ['blocks-id']);

    now = new Date('2026-12-18T10:50:00Z');
    google.calendarEvents.fails = true;
    await container.cradle.calendarNotificationService.readChangedCalendar(userId);
    const status = await agent.get('/api/settings/calendar');

    expect(google.calendarEvents.requests).toHaveLength(2);
    expect(status.body.blocksCalendars[0].lastReadAt).toBe('2026-12-18T10:42:00.000Z');
  });
});

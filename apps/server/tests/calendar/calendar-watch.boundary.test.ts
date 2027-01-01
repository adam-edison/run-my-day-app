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

const HOUR = 60 * 60 * 1000;

describe('Google Calendar watches with PostgreSQL and a fake Google service', () => {
  it('watches the chosen blocks calendar at the public address', async () => {
    const google = await startGoogleServiceFake();
    const app = createCalendarApp(google, { googleSettings: PUSH_SETTINGS });
    const { agent, userId } = await signUpCalendarUser(app, '198.51.100.51');
    google.calendarList.calendars = [{ id: 'blocks-id', summary: 'Blocks', primary: true }];
    await connectCalendar(agent);

    await chooseBlocksCalendars(agent, ['blocks-id']);
    const channels = google.calendarWatch.startedChannels;

    expect(channels).toMatchObject([
      {
        calendarId: 'blocks-id',
        address: 'https://push.example.com:8443/api/calendar/google/notifications',
      },
    ]);
    expect(channels[0]?.channelToken).not.toContain(userId);
    expect(channels[0]?.channelToken.length).toBeLessThanOrEqual(256);
  });

  it('watches nothing without a public address', async () => {
    const google = await startGoogleServiceFake();
    const container = createCalendarContainer(google);
    const app = container.cradle.appRouter.createApp();
    const { agent, userId } = await signUpCalendarUser(app, '198.51.100.52');
    google.calendarList.calendars = [{ id: 'blocks-id', summary: 'Blocks', primary: true }];
    await connectCalendar(agent);

    await chooseBlocksCalendars(agent, ['blocks-id']);
    await container.cradle.calendarReadRunner.keepWatchForUser(userId);

    expect(google.calendarWatch.startedChannels).toEqual([]);
  });

  it('renews a watch in the backup check within 24 hours of its end, and stops the old one', async () => {
    let now = new Date();
    const google = await startGoogleServiceFake();
    const container = createCalendarContainer(google, {
      googleSettings: PUSH_SETTINGS,
      clockClient: { now: () => now },
    });
    const app = container.cradle.appRouter.createApp();
    const { agent } = await signUpCalendarUser(app, '198.51.100.53');
    google.calendarList.calendars = [{ id: 'blocks-53', summary: 'Blocks', primary: true }];
    await connectCalendar(agent);
    await chooseBlocksCalendars(agent, ['blocks-53']);
    const [firstChannel] = google.calendarWatch.startedChannels;

    now = new Date(Date.now() + 143 * HOUR);
    await container.cradle.calendarBackupCheckService.checkCalendars();
    const startedBeforeRenewal = google.calendarWatch.startedChannels.length;
    now = new Date(Date.now() + 145 * HOUR);
    await container.cradle.calendarBackupCheckService.checkCalendars();
    const watchedCalendarIds = google.calendarWatch.startedChannels.map(
      channel => channel.calendarId
    );

    expect(startedBeforeRenewal).toBe(1);
    expect(watchedCalendarIds).toEqual(['blocks-53', 'blocks-53']);
    expect(google.calendarWatch.stoppedChannelIds).toEqual([firstChannel?.channelId]);
  });

  it('watches the other calendar and stops the earlier watch when the choice changes', async () => {
    const google = await startGoogleServiceFake();
    const app = createCalendarApp(google, { googleSettings: PUSH_SETTINGS });
    const { agent } = await signUpCalendarUser(app, '198.51.100.54');
    google.calendarList.calendars = [
      { id: 'blocks-id', summary: 'Blocks', primary: true },
      { id: 'other-id', summary: 'Other' },
    ];
    await connectCalendar(agent);
    await chooseBlocksCalendars(agent, ['blocks-id']);
    await chooseBlocksCalendars(agent, ['other-id']);
    const [blocksChannel, otherChannel] = google.calendarWatch.startedChannels;

    expect(otherChannel?.calendarId).toBe('other-id');
    expect(google.calendarWatch.stoppedChannelIds).toEqual([blocksChannel?.channelId]);
  });

  it('starts a fresh watch when the user connects again', async () => {
    const google = await startGoogleServiceFake();
    const app = createCalendarApp(google, { googleSettings: PUSH_SETTINGS });
    const { agent } = await signUpCalendarUser(app, '198.51.100.58');
    google.calendarList.calendars = [{ id: 'blocks-id', summary: 'Blocks', primary: true }];
    await connectCalendar(agent);
    await chooseBlocksCalendars(agent, ['blocks-id']);
    google.rejectIssuedRefreshTokens();

    await connectCalendar(agent);
    const [firstChannel, secondChannel] = google.calendarWatch.startedChannels;

    expect(secondChannel?.calendarId).toBe('blocks-id');
    expect(google.calendarWatch.stoppedChannelIds).toEqual([firstChannel?.channelId]);
  });

  it('stops the watch of the earlier Google account when the user connects another one', async () => {
    const google = await startGoogleServiceFake();
    const app = createCalendarApp(google, { googleSettings: PUSH_SETTINGS });
    const { agent } = await signUpCalendarUser(app, '198.51.100.59');
    google.calendarList.calendars = [{ id: 'blocks-id', summary: 'Blocks', primary: true }];
    await connectCalendar(agent);
    await chooseBlocksCalendars(agent, ['blocks-id']);

    google.calendarWatch.account = 'other-account@example.com';
    await connectCalendar(agent);
    const [firstChannel, secondChannel] = google.calendarWatch.startedChannels;

    expect(secondChannel?.account).toBe('other-account@example.com');
    expect(google.calendarWatch.stoppedChannelIds).toEqual([firstChannel?.channelId]);
  });

  it('moves the watch when the public address changes', async () => {
    const google = await startGoogleServiceFake();
    const app = createCalendarApp(google, { googleSettings: PUSH_SETTINGS });
    const { agent, userId } = await signUpCalendarUser(app, '198.51.100.60');
    google.calendarList.calendars = [{ id: 'blocks-id', summary: 'Blocks', primary: true }];
    await connectCalendar(agent);
    await chooseBlocksCalendars(agent, ['blocks-id']);
    const [firstChannel] = google.calendarWatch.startedChannels;

    const restarted = createCalendarContainer(google, {
      googleSettings: { ...PUSH_SETTINGS, CALENDAR_PUSH_ADDRESS: 'https://new.example.com' },
    });
    await restarted.cradle.calendarReadRunner.keepWatchForUser(userId);
    await restarted.cradle.calendarReadRunner.keepWatchForUser(userId);

    expect(google.calendarWatch.startedChannels.map(({ address }) => address)).toEqual([
      'https://push.example.com:8443/api/calendar/google/notifications',
      'https://new.example.com/api/calendar/google/notifications',
    ]);
    expect(google.calendarWatch.stoppedChannelIds).toEqual([firstChannel?.channelId]);
  });

  it('stops the watch before it gives back the permission on disconnect', async () => {
    const google = await startGoogleServiceFake();
    const app = createCalendarApp(google, { googleSettings: PUSH_SETTINGS });
    const { agent } = await signUpCalendarUser(app, '198.51.100.55');
    google.calendarList.calendars = [{ id: 'blocks-id', summary: 'Blocks', primary: true }];
    await connectCalendar(agent);
    await chooseBlocksCalendars(agent, ['blocks-id']);
    const [channel] = google.calendarWatch.startedChannels;

    const disconnect = await agent.delete('/api/settings/calendar/connection');

    expect(disconnect.body).toEqual({ state: 'notConnected' });
    expect(google.calendarWatch.stoppedChannelIds).toEqual([channel?.channelId]);
    expect(google.revokedTokens).toEqual(google.issuedRefreshTokens);
  });

  it('disconnects when Google does not stop the watch', async () => {
    const google = await startGoogleServiceFake();
    const app = createCalendarApp(google, { googleSettings: PUSH_SETTINGS });
    const { agent } = await signUpCalendarUser(app, '198.51.100.56');
    google.calendarList.calendars = [{ id: 'blocks-id', summary: 'Blocks', primary: true }];
    await connectCalendar(agent);
    await chooseBlocksCalendars(agent, ['blocks-id']);

    google.calendarWatch.failsStop = true;
    const disconnect = await agent.delete('/api/settings/calendar/connection');

    expect(disconnect.body).toEqual({ state: 'notConnected' });
    expect(google.revokedTokens).toEqual(google.issuedRefreshTokens);
  });

  it('saves the choice when Google refuses the watch, and tries again in the next check', async () => {
    const google = await startGoogleServiceFake();
    const container = createCalendarContainer(google, { googleSettings: PUSH_SETTINGS });
    const app = container.cradle.appRouter.createApp();
    const { agent, userId } = await signUpCalendarUser(app, '198.51.100.57');
    google.calendarList.calendars = [{ id: 'blocks-id', summary: 'Blocks', primary: true }];
    await connectCalendar(agent);

    google.calendarWatch.failsStart = true;
    await chooseBlocksCalendars(agent, ['blocks-id']);
    const status = await agent.get('/api/settings/calendar');
    google.calendarWatch.failsStart = false;
    await container.cradle.calendarReadRunner.keepWatchForUser(userId);

    expect(status.body.blocksCalendars).toMatchObject([{ id: 'blocks-id', name: 'Blocks' }]);
    expect(google.calendarWatch.startedChannels).toMatchObject([{ calendarId: 'blocks-id' }]);
  });
});

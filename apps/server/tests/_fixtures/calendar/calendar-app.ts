import { asValue } from 'awilix';
import type { Express } from 'express';
import request, { type Response, type Test } from 'supertest';
import type TestAgent from 'supertest/lib/agent';
import { onTestFinished } from 'vitest';

import type { AppSettings } from '../../../src/app-config.domain';
import type { AppContainer } from '../../../src/app.container';
import { ClockClient } from '../../../src/clock/clock.client';
import type { ClockClientInterface } from '../../../src/clock/clock.domain';
import {
  FAKE_GOOGLE_CLIENT_ID,
  FAKE_GOOGLE_CLIENT_SECRET,
  FAKE_TOKEN_ENCRYPTION_KEY,
  GoogleServiceFake,
} from '../../_fakes/google/google-service.fake';
import type { FakeGoogleEvent } from '../../_fakes/google/google-calendar-events.fake';
import { readSessionCookie, sendSignUp } from '../authentication/authentication-app';
import { toGoogleCalendarTestConfig } from '../server-config';
import { createDatabaseAppContainer } from '../test-app.container';

const GOOGLE_SETTINGS: Partial<AppSettings> = {
  GOOGLE_CLIENT_ID: FAKE_GOOGLE_CLIENT_ID,
  GOOGLE_CLIENT_SECRET: FAKE_GOOGLE_CLIENT_SECRET,
  CALENDAR_TOKEN_ENCRYPTION_KEY: FAKE_TOKEN_ENCRYPTION_KEY,
};

export const PUSH_SETTINGS: Partial<AppSettings> = {
  ...GOOGLE_SETTINGS,
  CALENDAR_PUSH_ADDRESS: 'https://push.example.com:8443',
};

interface CalendarAppOptions {
  googleSettings?: Partial<AppSettings>;
  clockClient?: ClockClientInterface;
}

interface ChangeReport {
  channelId: string;
  channelToken: string;
  state?: string;
}

export async function startGoogleServiceFake(): Promise<GoogleServiceFake> {
  const google = new GoogleServiceFake();
  await google.start();
  onTestFinished(() => google.stop());
  return google;
}

export function createCalendarApp(
  google: GoogleServiceFake,
  options: CalendarAppOptions = {}
): Express {
  return createCalendarContainer(google, options).cradle.appRouter.createApp();
}

export function createCalendarContainer(
  google: GoogleServiceFake,
  { googleSettings = GOOGLE_SETTINGS, clockClient = new ClockClient() }: CalendarAppOptions = {}
): AppContainer {
  const googleCalendar = toGoogleCalendarTestConfig(googleSettings);
  const appContainer = createDatabaseAppContainer({
    googleCalendar: { ...googleCalendar, endpoints: google.endpoints },
  });
  appContainer.register({ clockClient: asValue(clockClient) });
  return appContainer;
}

export function sendChangeReport(
  app: Express,
  { channelId, channelToken, state = 'exists' }: ChangeReport
): Test {
  return request(app).post('/api/calendar/google/notifications').set({
    'X-Goog-Channel-ID': channelId,
    'X-Goog-Channel-Token': channelToken,
    'X-Goog-Resource-State': state,
  });
}

export async function chooseBlocksCalendars(
  agent: TestAgent,
  calendarIds: string[]
): Promise<void> {
  await agent.put('/api/settings/calendar/blocks-calendars').send({ calendarIds });
}

export async function signUpCalendarUser(app: Express, clientAddress: string) {
  const signUp = await sendSignUp({ app, headers: { 'X-Forwarded-For': clientAddress } });
  const cookie = readSessionCookie(signUp);
  const agent = request.agent(app).set({ 'X-CSRF-Token': 'orpc', Cookie: cookie });
  return { agent, cookie, userId: String(signUp.body.user.id) };
}

export async function startConnection(agent: TestAgent): Promise<string> {
  const start = await agent.post('/api/settings/calendar/connection-attempts').send({});
  return String(start.body.authorizationUrl);
}

export async function answerConsent(authorizationUrl: string): Promise<string> {
  const consent = await fetch(authorizationUrl, { redirect: 'manual' });
  const callback = new URL(consent.headers.get('location') ?? '');
  return `${callback.pathname}${callback.search}`;
}

export async function finishConnection(agent: TestAgent, callbackPath: string): Promise<string> {
  const finish = await agent.get(callbackPath);
  return String(finish.headers.location);
}

export async function connectCalendar(agent: TestAgent): Promise<string> {
  const authorizationUrl = await startConnection(agent);
  const callbackPath = await answerConsent(authorizationUrl);
  return finishConnection(agent, callbackPath);
}

export async function startEventsRead(agent: TestAgent): Promise<Response> {
  return agent.post('/api/calendar/events/reads').send({});
}

export function toEventIds(response: Response | undefined): string[] {
  return response?.body.events.map((event: { googleEventId: string }) => event.googleEventId);
}

export function toGoogleEvent(id: string, summary: string, interval: string): FakeGoogleEvent {
  const [start, end] = interval.split('/');
  return { id, summary, start: { dateTime: start }, end: { dateTime: end } };
}

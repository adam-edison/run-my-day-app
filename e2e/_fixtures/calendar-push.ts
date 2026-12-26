import type { APIResponse, Page } from '@playwright/test';

import type { GoogleServiceFake } from '../../apps/server/tests/_fakes/google/google-service.fake';
import { calendarTest, toFakeGoogleEnv } from './calendar';

interface ChangeReport {
  channelId: string;
  channelToken?: string;
  state?: string;
}

export const calendarPushTest = calendarTest.extend({
  serverEnv: async ({ google }, use) => {
    await use({
      ...toFakeGoogleEnv(google),
      CALENDAR_PUSH_ADDRESS: 'https://push.example.com:8443',
    });
  },
});

export function sendChangeReport(
  page: Page,
  { channelId, channelToken, state = 'exists' }: ChangeReport
): Promise<APIResponse> {
  const token: Record<string, string> =
    channelToken === undefined ? {} : { 'X-Goog-Channel-Token': channelToken };
  return page.request.post('/api/calendar/google/notifications', {
    headers: { 'X-Goog-Channel-ID': channelId, 'X-Goog-Resource-State': state, ...token },
  });
}

export function findChannel(google: GoogleServiceFake, calendarId: string) {
  const channel = google.calendarWatch.startedChannels.find(
    started => started.calendarId === calendarId
  );
  return { channelId: channel?.channelId ?? '', channelToken: channel?.channelToken ?? '' };
}

export async function readLastReadAt(page: Page): Promise<string | null> {
  const response = await page.request.get('/api/settings/calendar', {
    headers: { 'X-CSRF-Token': 'orpc' },
    failOnStatusCode: true,
  });
  const status = (await response.json()) as { lastReadAt?: string | null };
  return status.lastReadAt ?? null;
}

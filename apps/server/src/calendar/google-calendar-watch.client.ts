import { z } from 'zod';

import type { AppConfig } from '../app-config.domain';
import type {
  ChannelStart,
  ChannelStop,
  GoogleCalendarWatchClientInterface,
  StartedChannel,
} from './calendar-watch.domain';
import { GoogleRequestError } from './calendar.error';

const REQUEST_TIMEOUT_MILLISECONDS = 10_000;
const NOT_FOUND = 404;

const channelSchema = z.looseObject({
  resourceId: z.string().min(1),
  expiration: z.coerce.number().int().positive().optional(),
});

export class GoogleCalendarWatchClient implements GoogleCalendarWatchClientInterface {
  private readonly calendarApi: string;

  constructor({ config }: { config: AppConfig }) {
    this.calendarApi = config.googleCalendar.endpoints.calendar;
  }

  async startChannel({
    accessToken,
    calendarId,
    channelId,
    channelToken,
    address,
  }: ChannelStart): Promise<StartedChannel> {
    const path = `/calendars/${encodeURIComponent(calendarId)}/events/watch`;
    const response = await this.post(path, accessToken, {
      id: channelId,
      type: 'web_hook',
      address,
      token: channelToken,
    });

    if (!response.ok) {
      throw new GoogleRequestError(`Google answered the watch request with ${response.status}`);
    }

    return this.readChannel(response);
  }

  async stopChannel({ accessToken, channelId, resourceId }: ChannelStop): Promise<void> {
    const response = await this.post('/channels/stop', accessToken, { id: channelId, resourceId });

    if (!response.ok && response.status !== NOT_FOUND) {
      throw new GoogleRequestError(
        `Google answered the request to stop a watch with ${response.status}`
      );
    }
  }

  private async readChannel(response: Response): Promise<StartedChannel> {
    try {
      const body: unknown = await response.json();
      const { resourceId, expiration } = channelSchema.parse(body);
      return { resourceId, expiresAt: expiration === undefined ? null : new Date(expiration) };
    } catch (error) {
      throw new GoogleRequestError('Google sent a calendar watch in an unknown format', {
        cause: error,
      });
    }
  }

  private async post(
    path: string,
    accessToken: string,
    fields: Record<string, string>
  ): Promise<Response> {
    const headers = {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': 'application/json',
    };
    const body = JSON.stringify(fields);
    const signal = AbortSignal.timeout(REQUEST_TIMEOUT_MILLISECONDS);

    try {
      return await fetch(`${this.calendarApi}${path}`, { method: 'POST', headers, body, signal });
    } catch (error) {
      throw new GoogleRequestError('Google did not answer the calendar watch request', {
        cause: error,
      });
    }
  }
}

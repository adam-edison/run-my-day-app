import type { CalendarEvent } from '@run-my-day/core/calendar';
import { z } from 'zod';

import type { AppConfig } from '../app-config.domain';
import type {
  CalendarEventsReadRequest,
  GoogleCalendarEventsClientInterface,
} from './calendar.domain';
import { GoogleRequestError } from './calendar.error';

const REQUEST_TIMEOUT_MILLISECONDS = 10_000;
const PAGE_SIZE = '2500';

const eventDateTimeSchema = z.looseObject({
  dateTime: z.string().optional(),
  date: z.string().optional(),
});

const eventSchema = z.looseObject({
  id: z.string().min(1).optional(),
  status: z.string().optional(),
  summary: z.string().optional(),
  start: eventDateTimeSchema.optional(),
  end: eventDateTimeSchema.optional(),
});

const eventsPageSchema = z.looseObject({
  items: z.array(eventSchema).default([]),
  nextPageToken: z.string().optional(),
});

type EventPage = z.infer<typeof eventsPageSchema>;
type GoogleEvent = z.infer<typeof eventSchema>;

export class GoogleCalendarEventsClient implements GoogleCalendarEventsClientInterface {
  private readonly calendarApi: string;

  constructor({ config }: { config: AppConfig }) {
    this.calendarApi = config.googleCalendar.endpoints.calendar;
  }

  async listEvents(request: CalendarEventsReadRequest): Promise<CalendarEvent[]> {
    const events = new Map<string, CalendarEvent>();
    let pageToken: string | undefined;

    do {
      const page = await this.readPage(request, pageToken);
      for (const event of page.items.flatMap(toCalendarEvent)) {
        events.set(event.googleEventId, event);
      }
      pageToken = page.nextPageToken;
    } while (pageToken !== undefined);

    return [...events.values()];
  }

  private async readPage(
    { accessToken, calendarId, timeMin, timeMax }: CalendarEventsReadRequest,
    pageToken: string | undefined
  ): Promise<EventPage> {
    const url = new URL(`${this.calendarApi}/calendars/${encodeURIComponent(calendarId)}/events`);
    url.searchParams.set('singleEvents', 'true');
    url.searchParams.set('orderBy', 'startTime');
    url.searchParams.set('timeMin', timeMin);
    url.searchParams.set('timeMax', timeMax);
    url.searchParams.set('maxResults', PAGE_SIZE);
    if (pageToken !== undefined) {
      url.searchParams.set('pageToken', pageToken);
    }

    const body = await this.get(url, accessToken);
    const page = eventsPageSchema.safeParse(body);
    if (!page.success) {
      throw new GoogleRequestError('Google sent calendar events in an unknown format', {
        cause: page.error,
      });
    }

    return page.data;
  }

  private async get(url: URL, accessToken: string): Promise<unknown> {
    const response = await this.fetchEvents(url, accessToken);
    if (!response.ok) {
      const status = response.status;
      throw new GoogleRequestError(`Google answered the calendar events request with ${status}`);
    }
    return this.readJson(response);
  }

  private async fetchEvents(url: URL, accessToken: string): Promise<Response> {
    const headers = { Authorization: `Bearer ${accessToken}` };
    const signal = AbortSignal.timeout(REQUEST_TIMEOUT_MILLISECONDS);
    try {
      return await fetch(url, { headers, signal });
    } catch (error) {
      throw new GoogleRequestError('Google did not answer the calendar events request', {
        cause: error,
      });
    }
  }

  private async readJson(response: Response): Promise<unknown> {
    try {
      return (await response.json()) as unknown;
    } catch (error) {
      throw new GoogleRequestError('Google sent calendar events in an unknown format', {
        cause: error,
      });
    }
  }
}

function toCalendarEvent(item: GoogleEvent): CalendarEvent[] {
  if (item.status === 'cancelled' || item.id === undefined) {
    return [];
  }

  return toDatedEvent(item.id, item.summary ?? '', item);
}

function toDatedEvent(googleEventId: string, title: string, item: GoogleEvent): CalendarEvent[] {
  const startDate = item.start?.date;
  const endDate = item.end?.date;
  if (startDate !== undefined && endDate !== undefined) {
    return [{ kind: 'allDay', googleEventId, title, startDate, endDate }];
  }

  const startsAt = item.start?.dateTime;
  const endsAt = item.end?.dateTime;
  if (startsAt === undefined || endsAt === undefined) {
    return [];
  }

  return [
    {
      kind: 'timed',
      googleEventId,
      title,
      startsAt: toUtcText(startsAt),
      endsAt: toUtcText(endsAt),
    },
  ];
}

function toUtcText(dateTime: string): string {
  return new Date(dateTime).toISOString();
}

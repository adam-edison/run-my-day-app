import type { GoogleCalendar } from '@run-my-day/core/calendar';
import { z } from 'zod';

import type { AppConfig } from '../app-config.domain';
import type { CalendarListEntry, GoogleCalendarListClientInterface } from './calendar.domain';
import { GoogleRequestError } from './calendar.error';

const REQUEST_TIMEOUT_MILLISECONDS = 10_000;

const PAGE_SIZE = '250';

const calendarListEntrySchema = z.looseObject({
  id: z.string().min(1),
  summary: z.string().optional(),
  summaryOverride: z.string().optional(),
  primary: z.boolean().optional(),
});

const calendarListPageSchema = z.looseObject({
  items: z.array(calendarListEntrySchema).default([]),
  nextPageToken: z.string().optional(),
});

type CalendarListPage = z.infer<typeof calendarListPageSchema>;

export class GoogleCalendarListClient implements GoogleCalendarListClientInterface {
  private readonly calendarApi: string;

  constructor({ config }: { config: AppConfig }) {
    this.calendarApi = config.googleCalendar.endpoints.calendar;
  }

  async listCalendars(accessToken: string): Promise<GoogleCalendar[]> {
    const entries: CalendarListEntry[] = [];
    let pageToken: string | undefined;

    do {
      const page = await this.readPage(accessToken, pageToken);
      entries.push(...page.items);
      pageToken = page.nextPageToken;
    } while (pageToken !== undefined);

    return entries.sort(compareEntries).map(toGoogleCalendar);
  }

  private async readPage(
    accessToken: string,
    pageToken: string | undefined
  ): Promise<CalendarListPage> {
    const url = new URL(`${this.calendarApi}/users/me/calendarList`);
    url.searchParams.set('maxResults', PAGE_SIZE);
    url.searchParams.set('showHidden', 'true');
    url.searchParams.set('minAccessRole', 'reader');

    if (pageToken !== undefined) {
      url.searchParams.set('pageToken', pageToken);
    }

    const body = await this.get(url, accessToken);
    const page = calendarListPageSchema.safeParse(body);

    if (!page.success) {
      throw new GoogleRequestError('Google sent a calendar list in an unknown format', {
        cause: page.error,
      });
    }

    return page.data;
  }

  private async get(url: URL, accessToken: string): Promise<unknown> {
    const headers = { Authorization: `Bearer ${accessToken}` };
    const signal = AbortSignal.timeout(REQUEST_TIMEOUT_MILLISECONDS);

    try {
      const response = await fetch(url, { headers, signal });

      if (!response.ok) {
        throw new GoogleRequestError(
          `Google answered the calendar list request with ${response.status}`
        );
      }

      return await response.json();
    } catch (error) {
      if (error instanceof GoogleRequestError) {
        throw error;
      }

      throw new GoogleRequestError('Google did not answer the calendar list request', {
        cause: error,
      });
    }
  }
}

function toName(entry: CalendarListEntry): string {
  return entry.summaryOverride ?? entry.summary ?? entry.id;
}

function toGoogleCalendar(entry: CalendarListEntry): GoogleCalendar {
  return { id: entry.id, name: toName(entry) };
}

function compareEntries(first: CalendarListEntry, second: CalendarListEntry): number {
  const primaryOrder = Number(second.primary === true) - Number(first.primary === true);

  if (primaryOrder !== 0) {
    return primaryOrder;
  }

  const firstName = toName(first);
  const secondName = toName(second);
  return firstName.localeCompare(secondName, 'en', { numeric: true });
}

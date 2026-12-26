import type { Express, Request, Response } from 'express';

import {
  type CalendarNotificationServiceInterface,
  GOOGLE_CALENDAR_NOTIFICATIONS_PATH,
} from './calendar-watch.domain';
import { ChannelRefusedError } from './calendar.error';

const NO_CONTENT = 204;
const FORBIDDEN = 403;

interface CalendarNotificationMiddlewareInput {
  calendarNotificationService: CalendarNotificationServiceInterface;
}

export class CalendarNotificationMiddleware {
  private readonly calendarNotificationService: CalendarNotificationServiceInterface;

  constructor({ calendarNotificationService }: CalendarNotificationMiddlewareInput) {
    this.calendarNotificationService = calendarNotificationService;
  }

  register(app: Express): void {
    app.post(GOOGLE_CALENDAR_NOTIFICATIONS_PATH, (request, response) =>
      this.receive(request, response)
    );
  }

  private receive(request: Request, response: Response): void {
    try {
      this.acceptNotification(request, response);
    } catch (error) {
      if (!(error instanceof ChannelRefusedError)) {
        throw error;
      }

      response.status(FORBIDDEN).json({ error: 'Forbidden' });
    }
  }

  private acceptNotification(request: Request, response: Response): void {
    const userId = this.calendarNotificationService.findUserIdOrThrow({
      channelId: request.get('X-Goog-Channel-ID') ?? '',
      channelToken: request.get('X-Goog-Channel-Token') ?? '',
    });
    response.status(NO_CONTENT).end();

    if (request.get('X-Goog-Resource-State') !== 'sync') {
      void this.calendarNotificationService.readChangedCalendar(userId);
    }
  }
}

import type { Express, Request } from 'express';
import { type Options, rateLimit } from 'express-rate-limit';

import { API_PATHS } from '../api/api.domain';
import type { AppConfig, RateLimitConfig } from '../app-config.domain';
import { GOOGLE_CALENDAR_NOTIFICATIONS_PATH } from '../calendar/calendar-watch.domain';

export class RateLimitMiddleware {
  private readonly rateLimit: RateLimitConfig;

  constructor({ config }: { config: AppConfig }) {
    this.rateLimit = config.rateLimit;
  }

  register(app: Express): void {
    const options: Partial<Options> = {
      windowMs: this.rateLimit.windowMilliseconds,
      limit: this.rateLimit.requestsPerWindow,
      standardHeaders: 'draft-8',
      legacyHeaders: false,
      message: { error: 'Too many requests' },
    };
    const notificationsLimiter = rateLimit(options);
    const apiLimiter = rateLimit({ ...options, skip: isGoogleNotification });

    app.use(GOOGLE_CALENDAR_NOTIFICATIONS_PATH, notificationsLimiter);
    app.use(API_PATHS, apiLimiter);
  }
}

function isGoogleNotification(request: Request): boolean {
  return request.originalUrl.toLowerCase().startsWith(GOOGLE_CALENDAR_NOTIFICATIONS_PATH);
}

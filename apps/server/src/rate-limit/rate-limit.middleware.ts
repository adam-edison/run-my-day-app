import type { Express } from 'express';
import { rateLimit } from 'express-rate-limit';

import { API_PATHS } from '../api/api.domain';
import type { AppConfig, RateLimitConfig } from '../app-config.domain';

export class RateLimitMiddleware {
  private readonly rateLimit: RateLimitConfig;

  constructor({ config }: { config: AppConfig }) {
    this.rateLimit = config.rateLimit;
  }

  register(app: Express): void {
    const limiter = rateLimit({
      windowMs: this.rateLimit.windowMilliseconds,
      limit: this.rateLimit.requestsPerWindow,
      standardHeaders: 'draft-8',
      legacyHeaders: false,
      message: { error: 'Too many requests' },
    });

    app.use(API_PATHS, limiter);
  }
}

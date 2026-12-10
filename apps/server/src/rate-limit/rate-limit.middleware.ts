import type { Express, Request } from 'express';
import { ipKeyGenerator, rateLimit } from 'express-rate-limit';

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
      keyGenerator: toRateLimitKey,
    });

    app.use(API_PATHS, limiter);
  }
}

function toRateLimitKey(request: Request): string {
  const clientAddress = request.ip ?? '';
  return ipKeyGenerator(clientAddress);
}

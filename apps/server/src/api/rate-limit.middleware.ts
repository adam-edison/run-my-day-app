import type { Express, Request } from 'express';
import { ipKeyGenerator, rateLimit } from 'express-rate-limit';

import type { RateLimitConfig, ServerConfig } from '../config';
import { API_PATHS } from './api-paths';

export class RateLimitMiddleware {
  private readonly rateLimit: RateLimitConfig;

  constructor({ config }: { config: ServerConfig }) {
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
  const { scope } = request;

  if (scope.hasRegistration('signedInUser')) {
    return `user:${scope.cradle.signedInUser.id}`;
  }

  const clientAddress = request.ip ?? '';
  return `address:${ipKeyGenerator(clientAddress)}`;
}

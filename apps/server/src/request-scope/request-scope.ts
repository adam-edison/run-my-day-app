import type { AwilixContainer } from 'awilix';

import type { AppServices } from '../container';

export type RequestScope = AwilixContainer<AppServices>;

declare module 'express-serve-static-core' {
  interface Request {
    scope: RequestScope;
  }
}

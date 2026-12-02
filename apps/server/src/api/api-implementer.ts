import { implement } from '@orpc/server';
import { contract } from '@run-my-day/core/contract';

import type { RequestScope } from '../request-scope/request-scope';

export interface ApiContext {
  scope: RequestScope;
}

export const api = implement(contract).$context<ApiContext>();

import type { IncomingHttpHeaders } from 'node:http';

import { implement, type Router } from '@orpc/server';
import { contract } from '@run-my-day/core/contract';
import type { AwilixContainer } from 'awilix';

import type { SignedInUser } from '../authentication/authentication.domain';
import type { DatabaseClientInterface, DatabaseTransaction } from '../database/database.domain';
import type { HealthReaderInterface } from '../health/health.domain';
import type { TaskServiceInterface } from '../task/task.domain';

interface ApiServices {
  signedInUser: SignedInUser;
  databaseClient: DatabaseClientInterface;
  databaseTransaction: DatabaseTransaction;
  healthService: HealthReaderInterface;
  taskService: TaskServiceInterface;
}

export interface ApiContext {
  scope: AwilixContainer<ApiServices>;
  headers: IncomingHttpHeaders;
}

export interface ApiRouterInput {
  healthController: { route: Router<typeof contract.health, ApiContext> };
  taskController: { routes: Router<typeof contract.tasks, ApiContext> };
}

export const api = implement(contract).$context<ApiContext>();

export const RPC_PATH = '/rpc';

export const REST_PATH = '/api';

export const API_PATHS = [RPC_PATH, REST_PATH];

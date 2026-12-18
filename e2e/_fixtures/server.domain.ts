import type { TestPostgres } from '../../apps/server/tests/_fixtures/database/database.domain';

export interface ServerFixtures {
  testPostgres: TestPostgres;
}

export interface WebBuildFixtures {
  isWebBuildCopied: boolean;
  webDirectory: string;
}

export interface ServerOptions {
  serverEnv: Record<string, string>;
  serverScript: string;
}

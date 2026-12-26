import {
  CONTRACT_VERSION,
  toLowestSupportedContractVersion,
} from '@run-my-day/core/contract-version';
import { describe, expect, it } from 'vitest';

import { ContractVersionCheckClient } from '../../../src/app-update/api/contract-version-check.client';
import { AuthenticationClient } from '../../../src/authentication/api/authentication.client';
import { BetterAuthClient } from '../../../src/authentication/api/better-auth.client';
import { HealthApiClient } from '../../../src/health/api/health-api.client';
import { ServerConnectionClient } from '../../../src/server-connection/api/server-connection.client';
import { startHttpServer } from '../../_fixtures/http-server';

describe('contract version check of the server connection', () => {
  describe('with a lowest supported version above the build in a health response', () => {
    it('reports an unsupported build', async () => {
      const origin = await startHttpServer((_request, response) => {
        response.setHeader('Content-Type', 'application/json');
        response.setHeader('X-Lowest-Supported-Contract-Version', '9999.0.0');
        response.end(JSON.stringify({ json: { status: 'ok', version: '1.2.3' } }));
      });
      const contractVersionCheck = new ContractVersionCheckClient();
      const serverConnection = new ServerConnectionClient({
        serverOrigin: origin,
        requestTimeoutMilliseconds: 10_000,
        contractVersionCheck,
      });
      const healthApi = new HealthApiClient({ serverConnection });

      await healthApi.checkHealth(new AbortController().signal);

      expect(contractVersionCheck.getSnapshot()).toBe('unsupported');
    });
  });

  describe('with a lowest supported version above the build in a sign-in response', () => {
    it('reports an unsupported build', async () => {
      const origin = await startHttpServer((_request, response) => {
        response.setHeader('Content-Type', 'application/json');
        response.setHeader('X-Lowest-Supported-Contract-Version', '9999.0.0');
        response.end('{"success":true}');
      });
      const contractVersionCheck = new ContractVersionCheckClient();
      const serverConnection = new ServerConnectionClient({
        serverOrigin: origin,
        requestTimeoutMilliseconds: 10_000,
        contractVersionCheck,
      });
      const betterAuth = new BetterAuthClient({ serverConnection });
      const authentication = new AuthenticationClient({ betterAuth });
      const credentials = { email: 'ada@example.com', password: 'a-long-test-password' };

      await authentication.signIn(credentials, new AbortController().signal);

      expect(contractVersionCheck.getSnapshot()).toBe('unsupported');
    });
  });

  describe('with a lowest supported version above the build in a response that breaks the schema', () => {
    it('reports an unsupported build', async () => {
      const origin = await startHttpServer((_request, response) => {
        response.setHeader('Content-Type', 'application/json');
        response.setHeader('X-Lowest-Supported-Contract-Version', '9999.0.0');
        response.end(JSON.stringify({ json: { status: 'ok', version: 7 } }));
      });
      const contractVersionCheck = new ContractVersionCheckClient();
      const serverConnection = new ServerConnectionClient({
        serverOrigin: origin,
        requestTimeoutMilliseconds: 10_000,
        contractVersionCheck,
      });
      const healthApi = new HealthApiClient({ serverConnection });

      await expect(healthApi.checkHealth(new AbortController().signal)).rejects.toMatchObject({
        issues: [expect.objectContaining({ path: ['version'] })],
      });
      expect(contractVersionCheck.getSnapshot()).toBe('unsupported');
    });
  });

  describe('with the lowest supported version of the build', () => {
    it('reports a supported build', async () => {
      const lowestSupportedVersion = toLowestSupportedContractVersion(CONTRACT_VERSION);
      const origin = await startHttpServer((_request, response) => {
        response.setHeader('Content-Type', 'application/json');
        response.setHeader('X-Lowest-Supported-Contract-Version', lowestSupportedVersion);
        response.end(JSON.stringify({ json: { status: 'ok', version: '1.2.3' } }));
      });
      const contractVersionCheck = new ContractVersionCheckClient();
      const serverConnection = new ServerConnectionClient({
        serverOrigin: origin,
        requestTimeoutMilliseconds: 10_000,
        contractVersionCheck,
      });
      const healthApi = new HealthApiClient({ serverConnection });

      await healthApi.checkHealth(new AbortController().signal);

      expect(contractVersionCheck.getSnapshot()).toBe('supported');
    });
  });
});

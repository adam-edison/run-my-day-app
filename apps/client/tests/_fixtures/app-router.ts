import { resolve } from 'node:path';

import { type MockContextConfig, renderRouter } from 'expo-router/testing-library';

type RouteOverrides = Extract<MockContextConfig, { appDir: string }>['overrides'];

const APP_DIRECTORY = resolve(__dirname, '../../src/app');

export async function renderAppRoutes(
  overrides: RouteOverrides,
  initialUrl: string
): Promise<void> {
  await renderRouter({ appDir: APP_DIRECTORY, overrides }, { initialUrl });
}

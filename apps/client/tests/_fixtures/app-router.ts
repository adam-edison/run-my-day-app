import { readdirSync } from 'node:fs';
import { basename, join, resolve } from 'node:path';

import { type MockContextConfig, renderRouter } from 'expo-router/testing-library';

type RouteOverrides = Extract<MockContextConfig, { appDir: string }>['overrides'];

const APP_DIRECTORY = resolve(__dirname, '../../src/app');

const ROUTE_FILES = readdirSync(APP_DIRECTORY, { recursive: true, encoding: 'utf8' }).filter(
  file => file.endsWith('.tsx') && basename(file) !== '_layout.tsx'
);

for (const file of ROUTE_FILES) {
  jest.requireActual(join(APP_DIRECTORY, file));
}

export async function renderAppRoutes(
  overrides: RouteOverrides,
  initialUrl: string
): Promise<void> {
  await renderRouter({ appDir: APP_DIRECTORY, overrides }, { initialUrl });
}

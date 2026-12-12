import { execFileSync } from 'node:child_process';

import { type Browser, chromium, expect, type Page } from '@playwright/test';

const SCREEN_CENTER_X = '540';
const FLING_MILLISECONDS = '60';

export async function openInAndroidChrome(url: string): Promise<{ browser: Browser; page: Page }> {
  const { port, origin } = new URL(url);
  execFileSync('adb', ['reverse', `tcp:${port}`, `tcp:${port}`]);
  execFileSync('adb', ['forward', 'tcp:9222', 'localabstract:chrome_devtools_remote']);
  execFileSync('adb', ['shell', 'am', 'start', '-a', 'android.intent.action.VIEW', '-d', url]);
  const browser = await connectToChrome();
  const pages = browser.contexts().flatMap(context => context.pages());
  const page = pages.find(candidate => candidate.url().startsWith(origin));

  if (page === undefined) {
    throw new Error('Chrome did not open the app');
  }

  return { browser, page };
}

export function dismissChromeMessage(): void {
  execFileSync('adb', ['shell', 'input', 'swipe', SCREEN_CENTER_X, '300', SCREEN_CENTER_X, '60']);
}

export function flingUp(): void {
  execFileSync('adb', [
    'shell',
    'input',
    'swipe',
    SCREEN_CENTER_X,
    '1900',
    SCREEN_CENTER_X,
    '400',
    FLING_MILLISECONDS,
  ]);
}

export function flingDown(): void {
  execFileSync('adb', [
    'shell',
    'input',
    'swipe',
    SCREEN_CENTER_X,
    '700',
    SCREEN_CENTER_X,
    '1500',
    FLING_MILLISECONDS,
  ]);
}

async function connectToChrome(): Promise<Browser> {
  const connection: { browser?: Browser } = {};

  await expect(async () => {
    connection.browser = await chromium.connectOverCDP('http://localhost:9222');
  }).toPass({ timeout: 30_000 });

  if (connection.browser === undefined) {
    throw new Error('Chrome did not accept a debugging connection');
  }

  return connection.browser;
}

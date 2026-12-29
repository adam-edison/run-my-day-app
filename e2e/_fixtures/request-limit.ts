import { expect, type Page } from '@playwright/test';

const WINDOW_TIMEOUT_MILLISECONDS = 70_000;

export async function waitForRequestsLeft(page: Page, count: number): Promise<void> {
  await expect
    .poll(() => readRequestsLeft(page), {
      message: `The server accepts ${count} more requests in this minute`,
      timeout: WINDOW_TIMEOUT_MILLISECONDS,
      intervals: [2000],
    })
    .toBeGreaterThanOrEqual(count);
}

async function readRequestsLeft(page: Page): Promise<number> {
  const response = await page.request.get('/api/health');
  const limit = response.headers().ratelimit ?? '';
  const [, left] = /\br=(\d+)/.exec(limit) ?? [];
  return Number(left);
}

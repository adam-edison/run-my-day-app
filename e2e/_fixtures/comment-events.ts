import type { Page } from '@playwright/test';

import type { CommentEvent, LoggedEvent } from './comment-events.domain';

export async function readCommentEvents(page: Page): Promise<CommentEvent[]> {
  const log = await page.request.get('/api/activity-log', {
    headers: { 'X-CSRF-Token': 'orpc' },
  });
  const events: LoggedEvent[] = await log.json();
  return events
    .filter(event => event.itemType === 'comment')
    .map(({ taskId, eventType, changes }) => ({ taskId, eventType, ...changes.text }));
}

import { randomUUID } from 'node:crypto';

import type { Page } from '@playwright/test';

import type { PlaylistTrackSetup } from './playlists.domain';

const CSRF_HEADERS = { 'x-csrf-token': 'orpc' };

export async function addPlaylist(
  page: Page,
  name: string,
  tracks: PlaylistTrackSetup[] = []
): Promise<string> {
  const created = await page.request.post('/api/playlists', {
    data: { name },
    headers: CSRF_HEADERS,
    failOnStatusCode: true,
  });
  const { id }: { id: string } = await created.json();

  if (tracks.length > 0) {
    const added = tracks.map(track => ({ id: randomUUID(), track }));
    await page.request.patch(`/api/playlists/${id}`, {
      data: { entryChanges: { added, deletedIds: [] } },
      headers: CSRF_HEADERS,
      failOnStatusCode: true,
    });
  }

  return id;
}

export async function archivePlaylist(page: Page, id: string): Promise<void> {
  await page.request.post(`/api/playlists/${id}/archive`, {
    data: {},
    headers: CSRF_HEADERS,
    failOnStatusCode: true,
  });
}

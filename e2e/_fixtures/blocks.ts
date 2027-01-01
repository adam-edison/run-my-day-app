import { randomUUID } from 'node:crypto';

import type { Page } from '@playwright/test';

import type { BlockContent, BlockSetup } from './blocks.domain';

const headers = { 'x-csrf-token': 'orpc' };

export async function addEmptyBlock(page: Page, name: string): Promise<string> {
  const created = await page.request.post('/api/blocks', {
    data: { name },
    headers,
    failOnStatusCode: true,
  });
  const block: { id: string } = await created.json();
  return block.id;
}

export async function addBlock(page: Page, { name, contents }: BlockSetup): Promise<string> {
  const id = await addEmptyBlock(page, name);
  await page.request.patch(`/api/blocks/${id}`, {
    data: { entryChanges: { added: contents.map(toEntry), deletedIds: [] } },
    headers,
    failOnStatusCode: true,
  });
  return id;
}

function toEntry(content: BlockContent) {
  return { id: randomUUID(), ...content };
}

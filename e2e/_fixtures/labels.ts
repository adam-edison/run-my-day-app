import { randomUUID } from 'node:crypto';

import type { Page } from '@playwright/test';

import type { LabelSetup, LongLabels } from './labels.domain';

const headers = { 'X-CSRF-Token': 'orpc' };
const longPlace = 'the garden behind the house of the whole family '.repeat(5);

export const longCategory = `Home and ${longPlace}`.slice(0, 200).trim();

export async function addLabel(
  page: Page,
  { kind, name, color = 'teal', parentId = null }: LabelSetup
): Promise<string> {
  const operationId = randomUUID();
  await page.request.post('/api/labels', {
    data: { kind, name, color, parentId, operationId },
    headers,
    failOnStatusCode: true,
  });
  return operationId;
}

export async function addLongLabels(page: Page): Promise<LongLabels> {
  const categoryId = await addLabel(page, { kind: 'category', name: longCategory });
  const first = await addLabel(page, { kind: 'tag', name: `First ${longPlace}`.slice(0, 200) });
  const secondName = `Second ${longPlace}`.slice(0, 200);
  const second = await addLabel(page, { kind: 'tag', name: secondName, parentId: first });
  const thirdName = `Third ${longPlace}`.slice(0, 200);
  const third = await addLabel(page, { kind: 'tag', name: thirdName, parentId: second });
  const tagIds = [first, second, third];

  for (let number = 4; number <= 10; number += 1) {
    const id = await addLabel(page, { kind: 'tag', name: `Tag ${number}`, color: 'orange' });
    tagIds.push(id);
  }

  return { categoryId, tagIds };
}

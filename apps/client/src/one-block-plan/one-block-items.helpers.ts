import type { OneBlockPage } from '@run-my-day/core/plan-view';

import type { OneBlockItem } from './one-block-plan.domain';

export const oneBlockItemHeight = 40;

export function toOneBlockItems({ sections }: OneBlockPage): OneBlockItem[] {
  if (sections.length === 0) {
    return [{ type: 'noSections', key: 'none' }];
  }

  return sections.flatMap(section => [
    { type: 'heading' as const, key: section.key, section },
    ...section.rows.map(row => ({
      type: 'row' as const,
      key: `${section.key} ${row.key}`,
      row,
    })),
  ]);
}

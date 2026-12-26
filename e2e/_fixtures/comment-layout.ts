import type { Locator, Page } from '@playwright/test';

import { hasLevelCenters, hasNoOverlaps, isBoxWithin, isPageInsideScreenWidth } from './boxes';
import type { CommentsLayout } from './layout.domain';

export async function readCommentsLayout(page: Page): Promise<CommentsLayout> {
  const section = page.getByRole('group', { name: 'Comments' });
  const rows = await section.getByRole('listitem').all();
  const boxes = await Promise.all(rows.map(row => row.boundingBox()));
  const sectionBox = await section.boundingBox();
  const rowLayouts = await Promise.all(rows.map(readRowLayout));

  return {
    isPageInsideScreenWidth: await isPageInsideScreenWidth(page),
    areRowsInsideSection: boxes.every(box => isBoxWithin(box, sectionBox)),
    areRowsApart: hasNoOverlaps(boxes),
    isDeleteOnDateLine: rowLayouts.every(layout => layout.isDeleteOnDateLine),
    isEachTextInsideItsRow: rowLayouts.every(layout => layout.isTextInsideRow),
  };
}

async function readRowLayout(row: Locator) {
  const date = row.getByText(/^\d{1,2} [A-Z][a-z]{2}|^New comment$/).first();
  const text = row.getByRole('region').or(row.getByRole('textbox'));
  const rowBox = await row.boundingBox();
  const dateBox = await date.boundingBox();
  const deleteBox = await row.getByRole('button', { name: 'Delete comment' }).boundingBox();
  const textBox = await text.boundingBox();

  return {
    isDeleteOnDateLine:
      hasLevelCenters([dateBox, deleteBox]) && hasNoOverlaps([dateBox, deleteBox]),
    isTextInsideRow: isBoxWithin(textBox, rowBox),
  };
}

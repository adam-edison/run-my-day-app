import type { Locator, Page } from '@playwright/test';

import { hasLevelCenters, hasNoOverlaps, isBoxWithin, isPageInsideScreenWidth } from './boxes';
import type { CommentsLayout } from './layout.domain';

export async function readCommentsLayout(page: Page): Promise<CommentsLayout> {
  const editor = page.getByRole('form', { name: 'Edit task' });
  const section = page.getByRole('group', { name: 'Comments' });
  const rows = await section.getByRole('listitem').all();
  const shownParts = section
    .getByLabel('New comment')
    .or(section.getByRole('button', { name: 'Add comment' }))
    .or(section.getByRole('alert'));
  const parts = [...(await shownParts.all()), ...rows];
  const editorBox = await editor.boundingBox();
  const boxes = await Promise.all(parts.map(part => part.boundingBox()));
  const rowLayouts = await Promise.all(rows.map(readRowLayout));
  const editButtons = [
    section.getByRole('button', { name: 'Save comment' }),
    section.getByRole('button', { name: 'Cancel' }),
  ];
  const editButtonBoxes = await Promise.all(
    editButtons.map(async button => ((await button.count()) === 0 ? null : button.boundingBox()))
  );
  const isEditing = editButtonBoxes.every(box => box !== null);

  return {
    isPageInsideScreenWidth: await isPageInsideScreenWidth(page),
    arePartsInsideEditor: boxes.every(box => isBoxWithin(box, editorBox)),
    arePartsApart: hasNoOverlaps(boxes),
    areActionsOnDateLine: rowLayouts.every(layout => layout.areActionsOnDateLine),
    isEachTextInsideItsRow: rowLayouts.every(layout => layout.isTextInsideRow),
    areEditButtonsSideBySide: !isEditing || hasLevelCenters(editButtonBoxes),
  };
}

async function readRowLayout(row: Locator) {
  const edit = row.getByRole('button', { name: 'Edit comment' });

  if ((await edit.count()) === 0) {
    return { areActionsOnDateLine: true, isTextInsideRow: true };
  }

  const texts = await row.getByText(/./).all();
  const [date, text] = texts;
  const rowBox = await row.boundingBox();
  const lineParts = [date, edit, row.getByRole('button', { name: 'Delete comment' })];
  const lineBoxes = await Promise.all(lineParts.map(part => part?.boundingBox() ?? null));
  const textBox = (await text?.boundingBox()) ?? null;

  return {
    areActionsOnDateLine: hasLevelCenters(lineBoxes) && hasNoOverlaps(lineBoxes),
    isTextInsideRow: isBoxWithin(textBox, rowBox) && hasNoOverlaps([...lineBoxes, textBox]),
  };
}

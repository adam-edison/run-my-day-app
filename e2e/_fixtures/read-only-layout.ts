import type { Locator, Page } from '@playwright/test';

import { hasNoOverlaps, isPageInsideScreenWidth } from './boxes';
import { bottomEdge } from './layout';
import type { ReadOnlyEditorLayout } from './layout.domain';
import { dueRow } from './detail-rows';

export const readOnlyLaidOut = {
  areFieldsClear: true,
  isEachFieldClosed: true,
  areFieldsApart: true,
  isPageInsideScreenWidth: true,
  isBarAtBottom: true,
};

export async function readReadOnlyEditorLayout(page: Page): Promise<ReadOnlyEditorLayout> {
  const form = page.getByRole('form', { name: 'Edit task' });
  const status = page.getByRole('button', { name: /^Status, / });
  const steps = page.getByRole('list', { name: 'Steps' });
  const fields = [
    form.getByLabel('Title', { exact: true }),
    page.getByRole('group', { name: /^Priority, / }),
    dueRow(page),
    steps,
  ];
  const parts = [status, ...fields];
  const opacities = await Promise.all(parts.map(readShownOpacity));
  const boxes = await Promise.all(parts.map(part => part.boundingBox()));
  const editingControls = form
    .getByRole('textbox')
    .or(form.getByRole('button', { name: /^(Clear the due date|Settings of )/ }))
    .or(form.getByLabel(/^Move /));

  return {
    areFieldsClear: opacities.every(opacity => opacity === 1),
    isEachFieldClosed: (await editingControls.count()) === 0,
    areFieldsApart: hasNoOverlaps(boxes),
    isPageInsideScreenWidth: await isPageInsideScreenWidth(page),
    isBarAtBottom:
      (await bottomEdge(page.getByRole('tablist', { name: 'Areas' }))) ===
      page.viewportSize()?.height,
  };
}

async function readShownOpacity(part: Locator): Promise<number> {
  return part.evaluate(element => {
    let opacity = 1;
    for (let node: Element | null = element; node !== null; node = node.parentElement) {
      opacity *= Number.parseFloat(getComputedStyle(node).opacity);
    }
    return opacity;
  });
}

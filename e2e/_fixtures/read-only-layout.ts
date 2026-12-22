import type { Locator, Page } from '@playwright/test';

import { hasNoOverlaps, isPageInsideScreenWidth } from './boxes';
import { bottomEdge } from './layout';
import type { ReadOnlyEditorLayout } from './layout.domain';
import { dueRow } from './detail-rows';

export async function readReadOnlyEditorLayout(page: Page): Promise<ReadOnlyEditorLayout> {
  const form = page.getByRole('form', { name: 'Edit task' });
  const status = page.getByRole('button', { name: /^Status, / });
  const fields = [
    form.getByLabel('Title', { exact: true }),
    page.getByRole('button', { name: /^Priority, / }),
    dueRow(page),
    page.getByRole('list', { name: 'Steps' }),
  ];
  const opacities = await Promise.all(fields.map(readShownOpacity));
  const boxes = await Promise.all([status, ...fields].map(part => part.boundingBox()));
  const bar = page.getByRole('toolbar', { name: 'Task actions' });

  return {
    areFieldsGreyed: opacities.every(opacity => opacity === 0.5),
    isStatusClear: (await readShownOpacity(status)) === 1,
    areFieldsApart: hasNoOverlaps(boxes),
    isPageInsideScreenWidth: await isPageInsideScreenWidth(page),
    isBarAtBottom: (await bottomEdge(bar)) === page.viewportSize()?.height,
  };
}

export async function isFocusInReadOnlyFields(page: Page): Promise<boolean> {
  return page.evaluate(() => document.activeElement?.closest('[aria-disabled="true"]') != null);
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

import type { Page } from '@playwright/test';

import { hasNoOverlaps, isBoxWithin, isPageInsideScreenWidth, isStacked } from './boxes';
import type { CreateAccountLayout } from './create-account.domain';

export async function readCreateAccountLayout(page: Page): Promise<CreateAccountLayout> {
  const form = page.getByRole('form', { name: 'Create an account' });
  const stack = [
    form.getByRole('heading', { name: 'Create an account' }),
    form.getByLabel('Name', { exact: true }),
    form.getByLabel('Email', { exact: true }),
    form.getByText('Password', { exact: true }),
    form.getByText('Use at least 16 characters.'),
    form.getByText(/^Strength:/),
    form.getByLabel('Password', { exact: true }),
    form.getByRole('button', { name: 'Create account' }),
  ];
  const alert = form.getByRole('alert');
  const parts = (await alert.isVisible()) ? [...stack, alert] : stack;
  const formBox = await form.boundingBox();
  const boxes = await Promise.all(parts.map(part => part.boundingBox()));

  return {
    isPageInsideScreenWidth: await isPageInsideScreenWidth(page),
    arePartsInsideForm: boxes.every(box => isBoxWithin(box, formBox)),
    arePartsApart: hasNoOverlaps(boxes),
    arePartsInOrder: await isStacked(stack),
  };
}

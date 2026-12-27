import type { Page } from '@playwright/test';

export const FLAG_COLORS = [
  'rgb(209, 67, 57)',
  'rgb(255, 210, 31)',
  'rgb(36, 111, 224)',
  'rgb(117, 117, 117)',
  'none',
];

export function readFlagColors(page: Page): Promise<string[]> {
  const menu = page.getByRole('menu', { name: 'Priority' });
  return menu.getByRole('menuitem').evaluateAll(items =>
    items.map(item => {
      const flag = item.querySelector('svg path');
      return flag === null ? 'no flag' : getComputedStyle(flag).fill;
    })
  );
}

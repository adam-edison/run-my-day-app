import type { Locator } from '@playwright/test';

export function readTopDay(list: Locator): Promise<string> {
  return list.evaluate(element => {
    const { left, top } = element.getBoundingClientRect();
    return document.elementFromPoint(left + 40, top + 15)?.textContent ?? '';
  });
}

export function scrollList(list: Locator, top: number): Promise<void> {
  return list.evaluate((element, offset) => {
    element.scrollTop = offset;
  }, top);
}

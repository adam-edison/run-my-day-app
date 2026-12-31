import type { Locator } from '@playwright/test';

import type { RowLines } from './history-runs.domain';

const LINE_WIDTH = 2;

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

export function readRowLines(rows: Locator): Promise<RowLines[][]> {
  return rows.evaluateAll(
    (elements, lineWidth) =>
      elements.map(element =>
        [...element.querySelectorAll('*')]
          .map(part => part.getBoundingClientRect())
          .filter(({ width, height }) => width === lineWidth && height > lineWidth * 10)
          .map(({ left, top, bottom }) => ({ left, top, bottom }))
      ),
    LINE_WIDTH
  );
}

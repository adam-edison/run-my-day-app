import type { Locator } from '@playwright/test';

import type { HistoryRowsLayout } from './history-layout.domain';

export function readHistoryRows(list: Locator): Promise<HistoryRowsLayout> {
  return list.evaluate(element => {
    const buttons = [...element.querySelectorAll('[role="listitem"] [role="button"]')];
    const areTextsApart = buttons.every(button => {
      const boxes = [...button.children].map(text => text.getBoundingClientRect());
      return boxes.slice(1).every((box, index) => (boxes[index]?.right ?? Infinity) <= box.left);
    });
    const areTextsInsideRows = buttons.every(button => {
      const row = button.getBoundingClientRect();
      const boxes = [...button.children].map(text => text.getBoundingClientRect());
      return boxes.every(box => box.top >= row.top && box.bottom <= row.bottom);
    });

    const texts = buttons.flatMap(button => [...button.children]);

    return {
      heights: [...new Set(buttons.map(button => button.getBoundingClientRect().height))],
      colors: buttons.map(button => getComputedStyle(button).backgroundColor),
      textColors: [...new Set(texts.map(text => getComputedStyle(text).color))],
      areTextsApart,
      areTextsInsideRows,
    };
  });
}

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

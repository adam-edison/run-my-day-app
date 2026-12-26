import type { Locator } from '@playwright/test';

import type { TaskListRowsLayout } from './task-list-rows.domain';

export function readTaskListRows(list: Locator): Promise<TaskListRowsLayout> {
  return list.evaluate(element => {
    const links = [...element.querySelectorAll('[role="listitem"] [role="link"]')];
    const boxes = links.map(link => link.getBoundingClientRect());
    const isTextApart = links.map(link => {
      const [title, due] = [...link.children].slice(1).map(part => part.getBoundingClientRect());
      return title !== undefined && (due === undefined || title.right <= due.left);
    });
    const isTextInside = links.map((link, index) =>
      [...link.children].every(part => {
        const box = part.getBoundingClientRect();
        const rowBox = boxes[index];
        return rowBox !== undefined && box.top >= rowBox.top && box.right <= rowBox.right;
      })
    );

    return {
      heights: [...new Set(boxes.map(box => box.height))],
      colors: links.map(link => getComputedStyle(link).backgroundColor),
      areTextsApart: isTextApart.every(Boolean),
      areTextsInsideRows: isTextInside.every(Boolean),
    };
  });
}

export function countShownLines(text: Locator): Promise<number> {
  return text.evaluate(element => {
    const { lineHeight } = getComputedStyle(element);
    return Math.round(element.clientHeight / Number.parseFloat(lineHeight));
  });
}

export async function countWholeRows(list: Locator, bar: Locator): Promise<number> {
  const listBox = await list.boundingBox();
  const barBox = await bar.boundingBox();
  const boxes = await list
    .getByRole('listitem')
    .evaluateAll(rows => rows.map(row => row.getBoundingClientRect().toJSON()));
  const top = listBox?.y ?? 0;
  const bottom = barBox?.y ?? 0;
  return boxes.filter(box => box.top >= top && box.bottom <= bottom).length;
}

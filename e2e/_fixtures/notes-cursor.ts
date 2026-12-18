import type { Locator } from '@playwright/test';

export async function clickBeforeCharacter(text: Locator, index: number): Promise<void> {
  const position = await text.evaluate((element, characterIndex) => {
    const node = element.firstChild;
    const range = document.createRange();
    if (node === null) {
      throw new Error('The clicked text has no characters');
    }
    range.setStart(node, characterIndex);
    range.setEnd(node, characterIndex + 1);
    const character = range.getBoundingClientRect();
    const box = element.getBoundingClientRect();
    return { x: character.left + 1 - box.left, y: character.top + character.height / 2 - box.top };
  }, index);
  await text.click({ position });
}

export async function readCaret(field: Locator): Promise<number | null> {
  return field.evaluate(element =>
    element instanceof HTMLTextAreaElement ? element.selectionStart : null
  );
}

export function endOf(markdown: string, text: string): number {
  return markdown.indexOf(text) + text.length;
}

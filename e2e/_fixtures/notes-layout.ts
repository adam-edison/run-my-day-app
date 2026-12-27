import type { Locator, Page } from '@playwright/test';

import {
  hasLevelCenters,
  hasNoOverlaps,
  isAbove,
  isBoxLeftOf,
  isEachInsideWidth,
  isInsideScreen,
  isPageInsideScreenWidth,
  readBox,
} from './boxes';
import type { NoteHeadersLayout, NotesLayout } from './layout.domain';

export async function readNotesLayout(page: Page, notes: Locator): Promise<NotesLayout> {
  const heading = page.getByRole('heading', { name: 'Notes', exact: true });
  const comments = page.getByRole('group', { name: 'Comments' });

  return {
    isHeadingAboveNotes: await isAbove(heading, notes),
    areNotesAboveComments: await isAbove(notes, comments),
    areNotesInsidePage: await isEachInsideWidth(notes, page.locator('body')),
    isPageInsideScreenWidth: await isPageInsideScreenWidth(page),
  };
}

export async function readNoteHeadersLayout(notes: Locator): Promise<NoteHeadersLayout> {
  const headers = await notes.getByRole('button').all();
  const layouts = await Promise.all(headers.map(readNoteHeaderLayout));

  return {
    isEachArrowLeftOfText: layouts.every(layout => layout.isArrowLeftOfText),
    isEachArrowBesideFirstLine: layouts.every(layout => layout.isArrowBesideFirstLine),
  };
}

export async function isSectionBarLaidOut(page: Page, buttonNames: string[]): Promise<boolean> {
  const buttons = buttonNames.map(name => page.getByRole('button', { name, exact: true }));
  const boxes = await Promise.all(buttons.map(readBox));
  const inside = await Promise.all(buttons.map(button => isInsideScreen(page, button)));
  return hasNoOverlaps(boxes) && hasLevelCenters(boxes) && inside.every(Boolean);
}

async function readNoteHeaderLayout(header: Locator) {
  const arrow = header.locator('svg');
  const text = arrow.locator('xpath=../following-sibling::*');
  const arrowBox = await readBox(arrow);
  const textBox = await readBox(text);
  const lineHeight = await text.evaluate(element =>
    Number.parseFloat(getComputedStyle(element).lineHeight)
  );

  return {
    isArrowLeftOfText: isBoxLeftOf(arrowBox, textBox),
    isArrowBesideFirstLine: hasLevelCenters([arrowBox, { ...textBox, height: lineHeight }]),
  };
}

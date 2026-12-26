import type { Locator, Page } from '@playwright/test';

import { isAbove, isEachInsideWidth, isPageInsideScreenWidth } from './boxes';
import type { NotesLayout } from './layout.domain';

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

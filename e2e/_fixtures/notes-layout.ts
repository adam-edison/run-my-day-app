import type { Locator, Page } from '@playwright/test';

import { isAbove, isBoxWithin, isPageInsideScreenWidth } from './boxes';
import type { NotesLayout } from './layout.domain';
import { dueRow } from './detail-rows';

export async function readNotesLayout(page: Page, notes: Locator): Promise<NotesLayout> {
  const form = page.getByRole('form', { name: 'Edit task' });
  const due = dueRow(page);
  const steps = page.getByRole('list', { name: 'Steps' });
  const notesBox = await notes.boundingBox();
  const formBox = await form.boundingBox();

  return {
    isDueAboveNotes: await isAbove(due, notes),
    isNotesAboveSteps: await isAbove(notes, steps),
    areNotesInsideForm: isBoxWithin(notesBox, formBox),
    isPageInsideScreenWidth: await isPageInsideScreenWidth(page),
  };
}

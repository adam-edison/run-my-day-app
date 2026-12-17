import type { Page } from '@playwright/test';

import { isAbove, isInsideScreen, isPageInsideScreenWidth } from './boxes';
import type { EditorRefusalLayout } from './refusal-layout.domain';

export async function readEditorRefusalLayout(page: Page): Promise<EditorRefusalLayout> {
  const editor = page.getByRole('form', { name: 'Edit task' });
  const saveLine = editor.getByText('Not saved.', { exact: true });
  const reason = editor.getByRole('alert');
  const title = editor.getByLabel('Title', { exact: true });

  return {
    isPageInsideScreenWidth: await isPageInsideScreenWidth(page),
    isReasonInsideScreen: await isInsideScreen(page, reason),
    isReasonBetweenSaveLineAndTitle:
      (await isAbove(saveLine, reason)) && (await isAbove(reason, title)),
  };
}

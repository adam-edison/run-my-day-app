import type { Locator, Page } from '@playwright/test';

import type { ChosenFile } from './task-images.domain';

export async function drawImageFile(
  page: Page,
  name: string,
  mimeType: string
): Promise<ChosenFile> {
  const dataUrl = await page.evaluate(drawImage, mimeType);
  const base64 = dataUrl.split(',')[1] ?? '';
  return { name, mimeType, buffer: Buffer.from(base64, 'base64') };
}

export async function chooseImage(page: Page, button: Locator, file: ChosenFile): Promise<void> {
  const fileChooser = page.waitForEvent('filechooser');
  await button.click();
  await (await fileChooser).setFiles(file);
}

export async function isImageShown(container: Locator, altText: string): Promise<boolean> {
  const image = container.locator(`img[alt="${altText}"]`);

  if ((await image.count()) !== 1) {
    return false;
  }

  return image.evaluate(element => element instanceof HTMLImageElement && element.naturalWidth > 0);
}

function drawImage(mimeType: string): string {
  const canvas = document.createElement('canvas');
  canvas.width = 40;
  canvas.height = 30;
  return canvas.toDataURL(mimeType);
}

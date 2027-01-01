import { randomUUID } from 'node:crypto';

import { expect, type Locator, type Page } from '@playwright/test';

import { createSong } from './music-song';
import { addTask } from './routine-run';
import type { CreatedTask } from './routine-run.domain';
import { checkScreen } from './screen-fit';

const longName = `Whistle ${'of the steam train on the northern coast '.repeat(6)}`.trim();

export async function checkSoundScreens(page: Page): Promise<void> {
  await checkSoundsTab(page);
  const task = await addTask(page, { title: 'Workout', steps: [toLongStep()] });
  await checkStepSounds(page, task);
  await checkSoundWindows(page);
  await page.goto('/library');
}

async function checkSoundsTab(page: Page): Promise<void> {
  await checkScreen(page, 'the tab for sounds without sounds', async () => {
    await page.goto('/sounds');
    await expect(page.getByText('Add a sound file to play it when a step starts.')).toBeVisible();
  });

  await checkScreen(page, 'the message about a file that is not a sound', async () => {
    const button = page.getByRole('button', { name: 'Add a sound file' });
    await chooseFile(page, button, { name: 'notes.mp3', buffer: Buffer.from('no sound') });
    await expect(page.getByText('This file is not a sound. Choose another file.')).toBeVisible();
  });

  await checkScreen(page, '12 sounds with a very long name and one without a file', async () => {
    for (let number = 1; number <= 11; number += 1) {
      await addSoundFile(page, number === 1 ? 'chime.flac' : `${number} ${longName}.flac`);
      await expect(page.getByRole('button', { name: /^More for / })).toHaveCount(number);
    }
    await page.request.post('/api/own-sounds', {
      data: { name: 'Boxing bell', operationId: randomUUID() },
      headers: { 'X-CSRF-Token': 'orpc' },
      failOnStatusCode: true,
    });
    await page.reload();
    await expect(page.getByText('Not on this device')).toBeVisible();
  });

  await checkScreen(page, 'the menu of a sound', async () => {
    await page.getByRole('button', { name: 'More for Chime' }).click();
    await expect(page.getByRole('menuitem', { name: 'Choose another file' })).toBeVisible();
  });

  await checkScreen(page, 'the window for the name of a sound, with an error', async () => {
    const dialog = page.getByRole('dialog', { name: 'Name of the sound' });
    await page.getByRole('menuitem', { name: 'Rename' }).click();
    await dialog.getByRole('textbox').fill('');
    await dialog.getByRole('button', { name: 'Save' }).click();
    await expect(dialog.getByText('Enter a name.')).toBeVisible();
  });
  await page.keyboard.press('Escape');

  await checkScreen(page, 'the question before a sound is removed', async () => {
    const more = page.getByRole('button', { name: /^More for 2 Whistle/ });
    await more.click();
    await page.getByRole('menuitem', { name: 'Remove' }).click();
    await expect(page.getByText('Your file stays on the device.')).toBeVisible();
  });
  await page.keyboard.press('Escape');
}

async function checkStepSounds(page: Page, task: CreatedTask): Promise<void> {
  const row = page.getByRole('button', { name: /^Sounds and vibrations, / });
  const rows = page.getByRole('list', { name: 'Sounds and vibrations' }).getByRole('listitem');

  await checkScreen(page, 'the page of a step with only its announcement', async () => {
    await page.goto(`/tasks/${task.id}/steps/${task.steps[0]?.id}`);
    await expect(row).toBeVisible();
  });

  await checkScreen(page, 'a list with only the announcement of a very long step', async () => {
    await row.click();
    await expect(rows).toHaveCount(1);
  });

  await checkScreen(page, 'a list of 12 items with the longest names', async () => {
    await page.getByRole('button', { name: 'Remove Announcement' }).click();
    await addSound(page, /^Add 2 Whistle/);
    await addSound(page, 'Add Boxing bell, not on this device');
    await openTracks(page);
    await page.getByRole('button', { name: /^Add Zebra Song/ }).click();
    for (let count = 0; count < 8; count += 1) {
      await page.getByRole('button', { name: 'Add a vibration' }).click();
    }
    await page.getByRole('button', { name: 'Add the announcement' }).click();
    await expect(rows).toHaveCount(12);
  });
}

async function checkSoundWindows(page: Page): Promise<void> {
  const tracks = page.getByRole('dialog', { name: 'A track from your Library' });

  await checkScreen(page, 'the window that adds a sound', async () => {
    await page.getByRole('button', { name: 'Add a sound', exact: true }).click();
    await expect(page.getByRole('dialog', { name: 'Add a sound' })).toBeVisible();
  });

  await checkScreen(page, 'the window that adds a track with a very long title', async () => {
    await page.getByRole('button', { name: 'A track from your Library' }).click();
    await expect(tracks.getByRole('button', { name: /^Add Zebra Song/ })).toBeVisible();
  });

  await checkScreen(page, 'a search for a track without matches', async () => {
    await tracks.getByRole('textbox', { name: 'Search tracks' }).fill('polka');
    await expect(tracks.getByText('No tracks match.')).toBeVisible();
  });
  await page.keyboard.press('Escape');
}

async function addSoundFile(page: Page, name: string): Promise<void> {
  const button = page.getByRole('button', { name: 'Add a sound file' });
  await chooseFile(page, button, { name, buffer: createSong(1) });
}

async function addSound(page: Page, name: string | RegExp): Promise<void> {
  const window = page.getByRole('dialog', { name: 'Add a sound' });
  await page.getByRole('button', { name: 'Add a sound', exact: true }).click();
  await window.getByRole('button', { name }).click();
  await expect(window).toBeHidden();
}

async function openTracks(page: Page): Promise<void> {
  await page.getByRole('button', { name: 'Add a sound', exact: true }).click();
  await page.getByRole('button', { name: 'A track from your Library' }).click();
}

async function chooseFile(
  page: Page,
  button: Locator,
  file: { name: string; buffer: Buffer }
): Promise<void> {
  const fileChooser = page.waitForEvent('filechooser');
  await button.click();
  await (await fileChooser).setFiles({ ...file, mimeType: 'audio/flac' });
}

function toLongStep() {
  const title = `Stretch ${'every part of the whole body '.repeat(8)}`.slice(0, 200).trim();
  return { title, estimateSeconds: 300 };
}

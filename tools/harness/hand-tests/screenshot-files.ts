import { randomUUID } from 'node:crypto';
import { mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';

import type { PageHarness } from '../harness.domain';
import { inTransaction, withProgressStore } from '../progress-store';
import { findScreenshotTicket, removeScreenshot, type CasePlace } from './entry-store';
import { addScreenshotFromPage } from './older-page';

const PNG_START = Buffer.from('89504e470d0a1a0a', 'hex');
const JPEG_START = Buffer.from('ffd8ff', 'hex');

const PICTURE_KINDS = [
  { extension: 'png', type: 'image/png', isKind: isPng },
  { extension: 'jpg', type: 'image/jpeg', isKind: isJpeg },
  { extension: 'webp', type: 'image/webp', isKind: isWebp },
];

export interface Picture {
  type: string;
  content: Buffer;
}

export function toScreenshotPath(
  harness: PageHarness,
  ticketNumber: number,
  fileName: string
): string {
  return join(toTicketFolder(harness, ticketNumber), fileName);
}

export async function saveScreenshot(
  harness: PageHarness,
  place: CasePlace,
  content: Buffer
): Promise<string | undefined> {
  const kind = PICTURE_KINDS.find(listed => listed.isKind(content));

  if (kind === undefined) {
    return undefined;
  }

  const fileName = `${randomUUID()}.${kind.extension}`;
  await mkdir(toTicketFolder(harness, place.ticketNumber), { recursive: true });
  await writeFile(toScreenshotPath(harness, place.ticketNumber, fileName), content);
  withProgressStore(harness.databasePath, database =>
    inTransaction(database, () => addScreenshotFromPage(database, place, fileName))
  );
  return fileName;
}

export async function readScreenshot(
  harness: PageHarness,
  fileName: string
): Promise<Picture | undefined> {
  const ticketNumber = findTicket(harness, fileName);
  const kind = PICTURE_KINDS.find(({ extension }) => fileName.endsWith(`.${extension}`));

  if (ticketNumber === undefined || kind === undefined) {
    return undefined;
  }

  const content = await readFile(toScreenshotPath(harness, ticketNumber, fileName));
  return { type: kind.type, content };
}

export async function readPicture(path: string): Promise<Picture | undefined> {
  const content = await readFile(path).catch(() => Buffer.alloc(0));
  const kind = PICTURE_KINDS.find(listed => listed.isKind(content));
  return kind === undefined ? undefined : { type: kind.type, content };
}

export function deleteScreenshot(harness: PageHarness, fileName: string): void {
  withProgressStore(harness.databasePath, database =>
    inTransaction(database, () => removeScreenshot(database, fileName))
  );
}

export async function removeTicketScreenshots(
  harness: PageHarness,
  ticketNumber: number
): Promise<void> {
  await rm(toTicketFolder(harness, ticketNumber), { recursive: true, force: true });
}

function isPng(content: Buffer): boolean {
  return content.subarray(0, PNG_START.length).equals(PNG_START);
}

function isJpeg(content: Buffer): boolean {
  return content.subarray(0, JPEG_START.length).equals(JPEG_START);
}

function isWebp(content: Buffer): boolean {
  return (
    content.toString('latin1', 0, 4) === 'RIFF' && content.toString('latin1', 8, 12) === 'WEBP'
  );
}

function findTicket(harness: PageHarness, fileName: string): number | undefined {
  return withProgressStore(harness.databasePath, database =>
    findScreenshotTicket(database, fileName)
  );
}

function toTicketFolder({ databasePath }: PageHarness, ticketNumber: number): string {
  return join(dirname(databasePath), 'hand-tests', String(ticketNumber));
}

import { once } from 'node:events';
import { mkdtemp, rm } from 'node:fs/promises';
import type { Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { type Locator, test as base } from '@playwright/test';

import type { HandTestApp } from '../../tools/harness/hand-tests/hand-test.domain';
import { readHandTestText } from '../../tools/harness/hand-tests/hand-test-format.domain';
import { readHandTest, saveApp } from '../../tools/harness/hand-tests/hand-test-store';
import { startPageServer } from '../../tools/harness/hand-tests/page-server';
import { saveHandTest } from '../../tools/harness/hand-tests/save-hand-test';
import { listStreamMessages } from '../../tools/harness/hand-tests/stream-messages';
import type { PageHarness } from '../../tools/harness/harness.domain';
import { withProgressStore } from '../../tools/harness/progress-store';

const TICKET_NUMBER = 140;

export class HandTestPage {
  private server: Server | undefined;

  constructor(private readonly harness: PageHarness) {}

  get address(): string {
    return `http://localhost:${this.harness.page.port}`;
  }

  async start(): Promise<void> {
    this.server = await startPageServer(this.harness);
    const { port } = this.server.address() as AddressInfo;
    this.harness.page.port = port;
  }

  async stop(): Promise<void> {
    const server = this.server;

    if (server?.listening === true) {
      server.close();
      server.closeAllConnections();
      await once(server, 'close');
    }
  }

  publish(text: string): void {
    const { handTest, problems } = readHandTestText(text);

    if (problems.length > 0) {
      throw new Error(problems.join('\n'));
    }

    const published = { ticketNumber: TICKET_NUMBER, handTest, needsApp: true, casesToRepeat: [] };
    withProgressStore(this.harness.databasePath, database => saveHandTest(database, published));
  }

  changeApp(changes: Partial<HandTestApp>): void {
    withProgressStore(this.harness.databasePath, database =>
      saveApp(database, TICKET_NUMBER, changes)
    );
  }

  listNotes(): string[] {
    const handTest = withProgressStore(this.harness.databasePath, database =>
      readHandTest(database, TICKET_NUMBER)
    );
    return handTest?.cases.map(({ entry }) => entry.notes) ?? [];
  }

  listMessages(): string[] {
    const messages = withProgressStore(this.harness.databasePath, database =>
      listStreamMessages(database, TICKET_NUMBER)
    );
    return messages.map(({ text }) => text);
  }
}

export const test = base.extend<{ handTestPage: HandTestPage }>({
  permissions: ['clipboard-read', 'clipboard-write'],
  handTestPage: async ({ browser: _browser }, provide) => {
    const folder = await mkdtemp(join(tmpdir(), 'run-my-day-hand-tests-'));
    const page = { path: '', scriptPath: '', logPath: '', port: 0, httpsPort: 4142 };
    const claude = { path: 'false', timeoutMilliseconds: 5000 };
    const databasePath = join(folder, '.harness', 'progress.sqlite');
    const handTestPage = new HandTestPage({
      databasePath,
      page,
      claude,
      sessionRecordsFolder: folder,
      transcriptsFolder: folder,
    });
    await handTestPage.start();
    await provide(handTestPage);
    await handTestPage.stop();
    await rm(folder, { recursive: true });
  },
});

export function pasteScreenshot(field: Locator): Promise<void> {
  return field.evaluate(async element => {
    const canvas = document.createElement('canvas');
    const picture = await new Promise<Blob | null>(resolve => canvas.toBlob(resolve));
    const clipboardData = new DataTransfer();
    clipboardData.items.add(new File([picture ?? ''], 'pasted.png', { type: 'image/png' }));
    element.dispatchEvent(new ClipboardEvent('paste', { clipboardData, cancelable: true }));
  });
}

export { expect } from '@playwright/test';

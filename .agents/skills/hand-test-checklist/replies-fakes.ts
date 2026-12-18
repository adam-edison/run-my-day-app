import { mkdtempSync, utimesSync, writeFileSync } from 'node:fs';
import type { ServerResponse } from 'node:http';
import { tmpdir } from 'node:os';

export interface FakeReply {
  id: string;
  title: string;
  body: string;
  writtenAt: string;
}

export function makeRepliesFolder(replies: FakeReply[]): string {
  const folder = mkdtempSync(`${tmpdir()}/replies-`);
  for (const reply of replies) {
    const path = `${folder}/${reply.id}.md`;
    writeFileSync(path, `# ${reply.title}\n\n${reply.body}\n`);
    utimesSync(path, new Date(reply.writtenAt), new Date(reply.writtenAt));
  }
  return folder;
}

export function fakeResponse() {
  const sent: { status?: number; location?: string } = {};
  const response = {
    writeHead(status: number, headers: Record<string, string>) {
      sent.status = status;
      sent.location = headers.Location;
      return response;
    },
    end() {},
  };
  return { response: response as unknown as ServerResponse, sent };
}

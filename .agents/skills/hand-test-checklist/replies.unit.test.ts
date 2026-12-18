import { existsSync } from 'node:fs';
import type { IncomingMessage } from 'node:http';
import { describe, expect, it } from 'vitest';
import { fakeResponse, makeRepliesFolder } from './replies-fakes';
import { handleReply, repliesSection } from './replies.mts';

const MARKDOWN_REPLY = {
  id: 'markdown-enter',
  title: 'Markdown in comments',
  body: 'Notion uses **one Enter** per line.',
  writtenAt: '2026-12-18T09:00:00Z',
};
const RUN_REPLY = {
  id: 'run-rule',
  title: 'Running one thing at a time',
  body: 'See http://192.168.1.153:3099/',
  writtenAt: '2026-12-18T10:00:00Z',
};
const MARK_READ_BUTTON =
  '<form method="post" action="/replies/run-rule">' +
  '<button type="submit">Mark read</button></form>';

describe('the "Replies" section', () => {
  it('shows each reply with its title, text and a "Mark read" button, newest first', () => {
    const folder = makeRepliesFolder([MARKDOWN_REPLY, RUN_REPLY]);

    const section = repliesSection(folder);

    expect(section).toContain('<h1>Replies</h1>');
    const runAt = section.indexOf('Running one thing at a time');
    expect(runAt).toBeLessThan(section.indexOf('Markdown in comments'));
    expect(section).toContain('<b>one Enter</b>');
    expect(section).toContain('<a href="http://192.168.1.153:3099/">');
    expect(section).toContain(MARK_READ_BUTTON);
  });

  it('shows no heading when there are no replies', () => {
    expect(repliesSection(makeRepliesFolder([]))).toBe('');
  });
});

describe('marking a reply read', () => {
  it('moves the reply out of the section and returns to the checklist page', () => {
    const folder = makeRepliesFolder([RUN_REPLY]);
    const { response, sent } = fakeResponse();
    const request = { method: 'POST', url: '/replies/run-rule' } as IncomingMessage;

    expect(handleReply(request, response, folder)).toBe(true);

    expect(sent).toEqual({ status: 303, location: '/' });
    expect(existsSync(`${folder}/read/run-rule.md`)).toBe(true);
    expect(repliesSection(folder)).toBe('');
  });

  it('leaves the request to other handlers when the reply does not exist', () => {
    const { response } = fakeResponse();
    const request = { method: 'POST', url: '/replies/missing' } as IncomingMessage;

    expect(handleReply(request, response, makeRepliesFolder([]))).toBe(false);
  });
});

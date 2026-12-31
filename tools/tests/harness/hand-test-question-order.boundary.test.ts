import { describe, expect, it } from 'vitest';

import { startHarness } from '../../harness/start-harness';
import { stopHarness } from '../../harness/stop-harness';
import { checkStreams } from '../../harness/stream-check';
import { startIdleStreams } from '../_fixtures/harness/github';
import { openPage, readPageList } from '../_fixtures/harness/hand-tests';
import { changeFakeSession, findFakeSession, listClaudeCalls } from '../_fixtures/harness/harness';
import { chooseSessionOptions } from '../_fixtures/harness/session-options';
import {
  copyTranscript,
  sendAnswer,
  waitForDeveloper,
  writeByDeveloper,
  writeByStream,
} from '../_fixtures/harness/transcripts';

const FOLDERS = '#38 Scan folders';
const TAGS = '#40 Add tags';
const NOTES = '#41 Add notes';
const TITLES = { 38: 'Scan folders', 40: 'Add tags', 41: 'Add notes' };

describe('the order of the questions on the hand test page', () => {
  it('starts with the oldest question, and uses the ticket number for the same time', async () => {
    const harness = await startIdleStreams(TITLES);
    const early = '2026-01-02T08:00:00.000Z';
    const late = '2026-01-02T09:30:00.000Z';
    await waitForDeveloper(harness, [writeByStream('notes', 'Which note?', early)], NOTES);
    await waitForDeveloper(harness, [writeByStream('folders', 'Which one?', late)], FOLDERS);
    await waitForDeveloper(harness, [writeByStream('tags', 'Which tag?', early)], TAGS);

    const { questions } = await readPageList(await openPage(harness));

    expect(questions.map(({ ticketNumber }) => ticketNumber)).toEqual([40, 41, 38]);
  });

  it('moves a ticket to the end when its stream asks something new after an answer', async () => {
    const harness = await startIdleStreams(TITLES);
    const first = '2026-01-02T08:00:00.000Z';
    const second = '2026-01-02T09:00:00.000Z';
    await waitForDeveloper(harness, [writeByStream('folders', 'Which one?', first)], FOLDERS);
    await waitForDeveloper(harness, [writeByStream('tags', 'Which tag?', second)], TAGS);
    const address = await openPage(harness);
    const before = await readPageList(address);

    await sendAnswer(address, 'Which one?', 'Music.');
    await checkStreams(harness);
    const wake = (await listClaudeCalls(harness, '--bg')).at(-1);
    const reply = writeByStream('new', 'All of them?');
    await waitForDeveloper(harness, [writeByDeveloper(wake?.at(-1) ?? ''), reply], FOLDERS);
    const after = await readPageList(address);

    expect(before.questions.map(({ ticketNumber }) => ticketNumber)).toEqual([38, 40]);
    expect(after.questions.map(({ ticketNumber }) => ticketNumber)).toEqual([40, 38]);
  });

  it('stays the same when a stream continues in a copy of its session', async () => {
    const harness = await startIdleStreams({ 38: 'Scan folders', 40: 'Add tags' });
    const first = '2026-01-02T08:00:00.000Z';
    const second = '2026-01-02T09:00:00.000Z';
    await waitForDeveloper(harness, [writeByStream('folders', 'Which one?', second)], FOLDERS);
    await waitForDeveloper(harness, [writeByStream('tags', 'Which tag?', first)], TAGS);
    const folders = await findFakeSession(harness, FOLDERS);
    const tags = await findFakeSession(harness, TAGS);
    await stopHarness(harness);
    await changeFakeSession(harness, FOLDERS, { name: 'The first stopped session' });
    await changeFakeSession(harness, TAGS, { name: 'The second stopped session' });

    await startHarness(chooseSessionOptions(harness, { model: 'opus', effort: 'low' }));
    const foldersCopy = await findFakeSession(harness, FOLDERS);
    const tagsCopy = await findFakeSession(harness, TAGS);
    await copyTranscript(harness, folders.sessionId, foldersCopy.sessionId);
    await copyTranscript(harness, tags.sessionId, tagsCopy.sessionId);
    await waitForDeveloper(harness, [], FOLDERS);
    await waitForDeveloper(harness, [], TAGS);
    const { questions } = await readPageList(await openPage(harness));

    expect(foldersCopy.sessionId).not.toBe(folders.sessionId);
    expect(tagsCopy.sessionId).not.toBe(tags.sessionId);
    expect(questions).toMatchObject([
      { ticketNumber: 40, question: { writtenAt: first } },
      { ticketNumber: 38, question: { writtenAt: second } },
    ]);
  });
});

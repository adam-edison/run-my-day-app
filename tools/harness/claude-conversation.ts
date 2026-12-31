import { glob, open, stat, type FileHandle } from 'node:fs/promises';
import { join } from 'node:path';

import { isRecord } from '../github/settings-value';
import { isHarnessNotice } from './hand-tests/hand-test-message.domain';
import type { Harness } from './harness.domain';

const FIRST_READ_LENGTH = 1_000_000;
const READ_GROWTH = 4;
const PROMPT_MARK = '"origin":{"kind":"human"';
const FINAL_REASONS = ['end_turn', 'stop_sequence'];
const FINAL_MARKS = FINAL_REASONS.map(reason => `"stop_reason":"${reason}"`);
const TURN_MARKS = ['"type":"user"', '"type":"assistant"'];
const SUBAGENT_MARK = '"isSidechain":true';
const REJECTION_START = 'Stop hook feedback:';
const CHECK_END = 'stop_hook_summary';
const WORK_NOTE_MARKS = ['"stop_reason":"tool_use"', '"type":"text"'];
const NEEDED_MARKS = [PROMPT_MARK, REJECTION_START, CHECK_END, ...FINAL_MARKS, '"file_uuid"'];

type TranscriptLine = Record<string, unknown>;

export interface ChatMessage {
  id: string;
  text: string;
  writtenAt: string;
  isChecked: boolean;
  isAfterNotice: boolean;
}

export type WorkNote = Pick<ChatMessage, 'id' | 'text' | 'writtenAt'>;

export interface SentPicture {
  id: string;
  path: string;
  caption: string;
}

export interface Conversation {
  prompt: { text: string; writtenAt: string } | undefined;
  messages: ChatMessage[];
  workNotes: WorkNote[];
  pictures: SentPicture[];
}

export async function readConversation(
  harness: Pick<Harness, 'transcriptsFolder'>,
  sessionId: string
): Promise<Conversation> {
  const path = await findTranscript(harness, sessionId);
  return toConversation(path === undefined ? [] : await readTranscript(path));
}

async function findTranscript(
  { transcriptsFolder }: Pick<Harness, 'transcriptsFolder'>,
  sessionId: string
): Promise<string | undefined> {
  const found: { path: string; changedAt: number }[] = [];

  for await (const name of glob(`*/${sessionId}.jsonl`, { cwd: transcriptsFolder })) {
    const path = join(transcriptsFolder, name);
    const { mtimeMs } = await stat(path);
    found.push({ path, changedAt: mtimeMs });
  }

  return found.sort((first, second) => second.changedAt - first.changedAt)[0]?.path;
}

async function readTranscript(path: string): Promise<TranscriptLine[]> {
  const file = await open(path);

  try {
    const { size } = await file.stat();
    return await readNewestLines(file, size, FIRST_READ_LENGTH);
  } finally {
    await file.close();
  }
}

async function readNewestLines(
  file: FileHandle,
  size: number,
  length: number
): Promise<TranscriptLine[]> {
  const lines = await readEnd(file, size, length);
  const start = lines.map(isPrompt).lastIndexOf(true);
  return start !== -1 || length >= size
    ? lines.slice(Math.max(start, 0))
    : readNewestLines(file, size, length * READ_GROWTH);
}

async function readEnd(file: FileHandle, size: number, length: number): Promise<TranscriptLine[]> {
  const position = Math.max(size - length, 0);
  const { buffer, bytesRead } = await file.read({
    buffer: Buffer.alloc(size - position),
    position,
  });
  const lines = buffer.toString('utf8', 0, bytesRead).split('\n');
  const wholeLines = position === 0 ? lines : lines.slice(1);
  const newest = wholeLines.map(isPartOfTurn).lastIndexOf(true);
  const needed = wholeLines.filter(
    (line, index) =>
      index === newest || NEEDED_MARKS.some(mark => line.includes(mark)) || isWorkNote(line)
  );
  return needed.flatMap(parseLine).filter(line => line.isSidechain !== true);
}

function isPartOfTurn(line: string): boolean {
  return !line.includes(SUBAGENT_MARK) && TURN_MARKS.some(mark => line.includes(mark));
}

function isWorkNote(line: string): boolean {
  return WORK_NOTE_MARKS.every(mark => line.includes(mark));
}

function parseLine(text: string): TranscriptLine[] {
  try {
    const line: unknown = JSON.parse(text);
    return isRecord(line) ? [line] : [];
  } catch {
    return [];
  }
}

function toConversation(lines: TranscriptLine[]): Conversation {
  const prompt = lines.find(isPrompt);
  return {
    prompt:
      prompt === undefined
        ? undefined
        : { text: readText(prompt), writtenAt: String(prompt.timestamp) },
    messages: joinMessages(dropRejected(lines)),
    workNotes: lines.flatMap(readWorkNote),
    pictures: lines.flatMap(readPictures),
  };
}

function readWorkNote(line: TranscriptLine): WorkNote[] {
  const { type, message, timestamp } = line;
  const isNote = type === 'assistant' && isRecord(message) && message.stop_reason === 'tool_use';
  const text = isNote ? readText(line).trim() : '';
  return text === '' ? [] : [{ id: readMessageId(line), text, writtenAt: String(timestamp) }];
}

function dropRejected(lines: TranscriptLine[]): TranscriptLine[] {
  const rejected = lines.flatMap((line, index) =>
    isRejection(line) ? [readMessageId(lines.slice(0, index).filter(isFinalMessage).at(-1))] : []
  );
  return lines.filter(line => !isFinalMessage(line) || !rejected.includes(readMessageId(line)));
}

function isRejection(line: TranscriptLine): boolean {
  return line.isMeta === true && readText(line).startsWith(REJECTION_START);
}

function readMessageId(line: TranscriptLine | undefined): string {
  return isRecord(line?.message) ? String(line.message.id) : '';
}

function isPrompt(line: TranscriptLine): boolean {
  return isTyped(line) && !isHarnessNotice(readText(line));
}

function isNotice(line: TranscriptLine): boolean {
  return isTyped(line) && isHarnessNotice(readText(line));
}

function isTyped({ type, origin }: TranscriptLine): boolean {
  return type === 'user' && isRecord(origin) && origin.kind === 'human';
}

function isFinalMessage({ type, message }: TranscriptLine): boolean {
  return (
    type === 'assistant' && isRecord(message) && FINAL_REASONS.includes(String(message.stop_reason))
  );
}

function joinMessages(lines: TranscriptLine[]): ChatMessage[] {
  const messages = new Map<string, ChatMessage>();
  const lastCheckEnd = lines.map(({ subtype }) => subtype).lastIndexOf(CHECK_END);
  const firstNotice = lines.findIndex(isNotice);

  lines.forEach((line, index) => {
    if (!isFinalMessage(line)) {
      return;
    }

    const id = readMessageId(line);
    const { text, writtenAt } = messages.get(id) ?? { text: '', writtenAt: String(line.timestamp) };
    const isChecked = index < lastCheckEnd;
    const isAfterNotice = firstNotice !== -1 && index > firstNotice;
    const wholeText = `${text}\n\n${readText(line)}`.trim();
    messages.set(id, { id, text: wholeText, writtenAt, isChecked, isAfterNotice });
  });

  return [...messages.values()].filter(({ text }) => text !== '');
}

function readText({ message }: TranscriptLine): string {
  const content = isRecord(message) ? message.content : undefined;

  if (typeof content === 'string') {
    return content;
  }

  const parts = listRecords(content).filter(part => part.type === 'text');
  return parts.map(part => String(part.text)).join('\n\n');
}

function readPictures({ toolUseResult }: TranscriptLine): SentPicture[] {
  if (!isRecord(toolUseResult)) {
    return [];
  }

  const { attachments, caption } = toolUseResult;
  const pictures = listRecords(attachments).filter(({ isImage }) => isImage === true);
  return pictures.map(({ file_uuid: id, path }) => ({
    id: String(id),
    path: String(path),
    caption: typeof caption === 'string' ? caption : '',
  }));
}

function listRecords(value: unknown): Record<string, unknown>[] {
  return Array.isArray(value) ? value.filter(isRecord) : [];
}

import type { Token } from 'markdown-it';

export interface NoteSpan {
  text: string;
  isBold: boolean;
  isItalic: boolean;
  isCode: boolean;
  href: string | null;
}

export type NoteBlock =
  | { type: 'heading'; level: number; spans: NoteSpan[] }
  | { type: 'paragraph'; spans: NoteSpan[] }
  | { type: 'list'; isOrdered: boolean; start: number; items: NoteBlock[][] }
  | { type: 'quote'; blocks: NoteBlock[] }
  | { type: 'code'; text: string }
  | { type: 'rule' }
  | { type: 'section'; summary: string; blocks: NoteBlock[] };

export type NoteContainer =
  | { kind: 'root' | 'item' | 'quote'; blocks: NoteBlock[] }
  | { kind: 'list'; isOrdered: boolean; start: number; items: NoteBlock[][] }
  | { kind: 'section'; summary: string | null; blocks: NoteBlock[] };

export interface NoteSpanStyle {
  boldDepth: number;
  italicDepth: number;
  hrefs: (string | null)[];
}

export type NoteTokenHandler = (stack: NoteContainer[], token: Token, previous?: Token) => void;

export type NoteInlineHandler = (style: NoteSpanStyle, token: Token) => NoteSpan[];

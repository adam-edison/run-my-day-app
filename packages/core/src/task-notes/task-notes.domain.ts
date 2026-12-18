import type { Token } from 'markdown-it';

export interface StyledText {
  text: string;
  isBold: boolean;
  isItalic: boolean;
  isCode: boolean;
  href: string | null;
}

export interface NoteSource {
  sourceOffset: number;
  isSourceExact: boolean;
}

export type NoteSpan = StyledText & NoteSource;

export type NoteBlock =
  | { type: 'heading'; level: number; spans: NoteSpan[] }
  | { type: 'paragraph'; spans: NoteSpan[] }
  | { type: 'list'; isOrdered: boolean; start: number; items: NoteBlock[][] }
  | { type: 'quote'; blocks: NoteBlock[] }
  | ({ type: 'code'; text: string } & NoteSource)
  | { type: 'rule' }
  | ({ type: 'image'; path: string; altText: string } & NoteSource)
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

export interface NoteParse {
  notes: string;
  lineStarts: number[];
  previous?: Token;
}

export interface TextSearch {
  line: number;
  end: number;
  text: string;
}

export interface NoteLocator {
  notes: string;
  start: number;
  end: number;
  cursor: number;
}

export type NoteTokenHandler = (stack: NoteContainer[], token: Token, parse: NoteParse) => void;

export type NoteInlineHandler = (style: NoteSpanStyle, token: Token) => StyledText[];

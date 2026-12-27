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

export interface NoteHeading {
  type: 'heading';
  key: string;
  level: number;
  spans: NoteSpan[];
  blocks: NoteBlock[];
}

export type NoteBlock =
  | NoteHeading
  | { type: 'paragraph'; spans: NoteSpan[] }
  | { type: 'list'; isOrdered: boolean; start: number; items: NoteBlock[][] }
  | { type: 'quote'; blocks: NoteBlock[] }
  | ({ type: 'code'; text: string } & NoteSource)
  | { type: 'rule' }
  | ({ type: 'image'; path: string; altText: string } & NoteSource);

export type NoteContainer =
  | { kind: 'root' | 'item' | 'quote'; blocks: NoteBlock[] }
  | { kind: 'list'; isOrdered: boolean; start: number; items: NoteBlock[][] };

export interface NoteSpanStyle {
  boldDepth: number;
  italicDepth: number;
  hrefs: (string | null)[];
}

export interface NoteParse {
  notes: string;
  lineStarts: number[];
  headingCounts: Map<string, number>;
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

export interface NoteHeader {
  key: string;
  name: string;
  isEmpty: boolean;
  imagePaths: string[];
}

export interface NoteText {
  place: string;
  text: string;
}

export interface NoteTextChange {
  place: string;
  before: string;
  after: string;
}

interface NoteEditStart {
  text: string;
  expandedKeys: string[];
}

export interface ExpandedHeaders {
  keys: Partial<Record<string, string[]>>;
  editStarts: Partial<Record<string, NoteEditStart>>;
}

export type AllHeadersSwitch = 'expand' | 'collapse' | 'none';

export type NoteTokenHandler = (stack: NoteContainer[], token: Token, parse: NoteParse) => void;

export type NoteInlineHandler = (style: NoteSpanStyle, token: Token) => StyledText[];

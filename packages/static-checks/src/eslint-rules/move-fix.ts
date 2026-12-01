import type { Rule, SourceCode } from 'eslint';
import type * as ESTree from 'estree';

import { isEnableDirective } from './directive-pairs';
import type { ExportStatement } from './exported-names';
import type { FunctionStatement } from './function-statements';

export interface MoveTarget {
  sourceCode: SourceCode;
  statements: FunctionStatement[];
  lastExport: ExportStatement;
}

type ChunkEnd = FunctionStatement | ESTree.Comment;

export function createMoveFix({
  sourceCode,
  statements,
  lastExport,
}: MoveTarget): Rule.ReportFixer {
  const removalRanges = statements.map(statement => findRemovalRange(sourceCode, statement));
  const movedTexts = statements.map(statement => readMovedText(sourceCode, statement));

  return fixer => {
    const removals = removalRanges.map(range => fixer.removeRange(range));
    const insertion = fixer.insertTextAfter(lastExport, movedTexts.join(''));
    return [...removals, insertion];
  };
}

function findRemovalRange(sourceCode: SourceCode, statement: FunctionStatement): [number, number] {
  const start = findChunkStart(sourceCode, statement);
  const chunkEnd = findChunkEnd(sourceCode, statement);
  const end = findNextLineStart(sourceCode, chunkEnd);
  return [start, end];
}

function findNextLineStart(sourceCode: SourceCode, chunkEnd: ChunkEnd): number {
  const nextToken = sourceCode.getTokenAfter(chunkEnd, { includeComments: true });

  if (nextToken === null) {
    return sourceCode.text.length;
  }

  const nextLine = sourceCode.getLoc(nextToken).start.line;
  return sourceCode.getIndexFromLoc({ line: nextLine, column: 0 });
}

function readMovedText(sourceCode: SourceCode, statement: FunctionStatement): string {
  const start = findChunkStart(sourceCode, statement);
  const chunkEnd = findChunkEnd(sourceCode, statement);
  const [, end] = sourceCode.getRange(chunkEnd);
  const chunkText = sourceCode.text.slice(start, end);
  return `\n\n${chunkText}`;
}

function findChunkEnd(sourceCode: SourceCode, statement: FunctionStatement): ChunkEnd {
  const [firstCommentAfter] = sourceCode.getCommentsAfter(statement);

  if (firstCommentAfter === undefined) {
    return statement;
  }

  const statementLoc = sourceCode.getLoc(statement);
  const commentLoc = sourceCode.getLoc(firstCommentAfter);
  const isAdjacent = commentLoc.start.line === statementLoc.end.line + 1;
  const isEnable = isEnableDirective(firstCommentAfter);

  if (!isAdjacent || !isEnable) {
    return statement;
  }

  return firstCommentAfter;
}

function findChunkStart(sourceCode: SourceCode, statement: FunctionStatement): number {
  const comments = sourceCode.getCommentsBefore(statement);
  const locatedComments = comments.map(comment => sourceCode.getLoc(comment));
  const statementLine = sourceCode.getLoc(statement).start.line;

  const startLine = findAdjacentCommentLine(locatedComments, statementLine);
  return sourceCode.getIndexFromLoc({ line: startLine, column: 0 });
}

function findAdjacentCommentLine(comments: ESTree.SourceLocation[], line: number): number {
  const lastComment = comments.at(-1);

  if (lastComment === undefined) {
    return line;
  }

  if (lastComment.end.line !== line - 1) {
    return line;
  }

  const earlierComments = comments.slice(0, -1);
  return findAdjacentCommentLine(earlierComments, lastComment.start.line);
}

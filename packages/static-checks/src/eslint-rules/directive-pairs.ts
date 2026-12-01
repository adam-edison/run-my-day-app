import type { SourceCode } from 'eslint';
import type * as ESTree from 'estree';

import type { TopLevelStatement } from './exported-names';

export interface DirectivePair {
  disableStart: number;
  enableStart: number;
}

export interface SharedPairTarget {
  sourceCode: SourceCode;
  pairs: DirectivePair[];
  statements: TopLevelStatement[];
}

export function isEnableDirective(comment: ESTree.Comment): boolean {
  const text = comment.value.trim();
  return text.startsWith('eslint-enable');
}

export function listDirectivePairs(sourceCode: SourceCode): DirectivePair[] {
  const comments = sourceCode.getAllComments();
  const disableComments = comments.filter(isBlockDisableDirective);
  const pairs = disableComments.map(disable => findEnablePair(sourceCode, disable));
  return pairs.flat();
}

export function isInsideSharedPair(
  { sourceCode, pairs, statements }: SharedPairTarget,
  statement: TopLevelStatement
): boolean {
  const statementStart = readStart(sourceCode, statement);
  const wrappingPairs = pairs.filter(pair => isWrapped(pair, statementStart));
  const statementStarts = statements.map(other => readStart(sourceCode, other));
  return wrappingPairs.some(pair => countWrapped(pair, statementStarts) > 1);
}

function isBlockDisableDirective(comment: ESTree.Comment): boolean {
  const text = comment.value.trim();
  const isDisable = text.startsWith('eslint-disable');
  const isLineDirective = text.startsWith('eslint-disable-line');
  const isNextLineDirective = text.startsWith('eslint-disable-next-line');
  return isDisable && !isLineDirective && !isNextLineDirective;
}

function findEnablePair(sourceCode: SourceCode, disable: ESTree.Comment): DirectivePair[] {
  const comments = sourceCode.getAllComments();
  const disableStart = readStart(sourceCode, disable);
  const commentsAfter = comments.filter(comment => readStart(sourceCode, comment) > disableStart);
  const enable = commentsAfter.find(isEnableDirective);

  if (enable === undefined) {
    return [];
  }

  const enableStart = readStart(sourceCode, enable);
  return [{ disableStart, enableStart }];
}

function isWrapped(pair: DirectivePair, start: number): boolean {
  const isAfterDisable = start > pair.disableStart;
  const isBeforeEnable = start < pair.enableStart;
  return isAfterDisable && isBeforeEnable;
}

function countWrapped(pair: DirectivePair, starts: number[]): number {
  const wrappedStarts = starts.filter(start => isWrapped(pair, start));
  return wrappedStarts.length;
}

function readStart(sourceCode: SourceCode, node: ESTree.Comment | TopLevelStatement): number {
  const [start] = sourceCode.getRange(node);
  return start;
}

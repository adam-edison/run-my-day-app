import type { Rule } from 'eslint';
import type * as ESTree from 'estree';

export type TestCallback = ESTree.FunctionExpression | ESTree.ArrowFunctionExpression;

export type SourceRange = [number, number];

export interface NoCommentsOptions {
  allowInTestBodies?: boolean;
}

export interface CommentCheck {
  context: Rule.RuleContext;
  comment: ESTree.Comment;
  allowedRanges: SourceRange[];
}

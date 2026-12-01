import type { Rule } from 'eslint';
import type * as ESTree from 'estree';

import { getRootName } from './max-lines-per-test';

type TestCallback = ESTree.FunctionExpression | ESTree.ArrowFunctionExpression;

type SourceRange = [number, number];

interface NoCommentsOptions {
  allowInTestBodies?: boolean;
}

interface CommentCheck {
  context: Rule.RuleContext;
  comment: ESTree.Comment;
  allowedRanges: SourceRange[];
}

const noComments: Rule.RuleModule = {
  meta: {
    type: 'suggestion',
    docs: {
      description: 'Disallows comments other than lint and TypeScript directives',
      recommended: false,
    },
    schema: [
      {
        type: 'object',
        properties: { allowInTestBodies: { type: 'boolean' } },
        additionalProperties: false,
      },
    ],
    messages: {
      comment:
        'Remove the comment. The rule accepts only lint directives, TypeScript directives, and step comments in test bodies.',
    },
  },

  create(context) {
    const options = readOptions(context);
    const testBodyRanges: SourceRange[] = [];

    return {
      CallExpression: call => testBodyRanges.push(...findTestBodyRanges(context, call)),
      'Program:exit': () => {
        const allowedRanges = listAllowedRanges(options, testBodyRanges);
        checkComments(context, allowedRanges);
      },
    };
  },
};

export default noComments;

function readOptions(context: Rule.RuleContext): NoCommentsOptions {
  const options: NoCommentsOptions | undefined = context.options[0];
  return options ?? {};
}

function isShebang(comment: ESTree.Comment): boolean {
  const type: string = comment.type;
  return type === 'Shebang';
}

function isDirective(comment: ESTree.Comment): boolean {
  const directivePattern = /^\s*(?:eslint-|@ts-)/;
  return directivePattern.test(comment.value);
}

function isFunction(node: ESTree.Node): node is TestCallback {
  return node.type === 'FunctionExpression' || node.type === 'ArrowFunctionExpression';
}

function findTestBodyRanges(context: Rule.RuleContext, call: ESTree.CallExpression): SourceRange[] {
  const testFunctions = new Set(['it', 'test']);
  const name = getRootName(call.callee);

  if (!testFunctions.has(name)) {
    return [];
  }

  const callbacks = call.arguments.filter(isFunction);
  return callbacks.map(callback => context.sourceCode.getRange(callback.body));
}

function isInsideRange(commentRange: SourceRange, range: SourceRange): boolean {
  const startsInside = commentRange[0] >= range[0];
  const endsInside = commentRange[1] <= range[1];
  return startsInside && endsInside;
}

function isInsideAnyRange(commentRange: SourceRange, ranges: SourceRange[]): boolean {
  return ranges.some(range => isInsideRange(commentRange, range));
}

function listAllowedRanges(
  options: NoCommentsOptions,
  testBodyRanges: SourceRange[]
): SourceRange[] {
  if (!options.allowInTestBodies) {
    return [];
  }

  return testBodyRanges;
}

function isAllowedComment({ context, comment, allowedRanges }: CommentCheck): boolean {
  const commentRange = context.sourceCode.getRange(comment);
  const isInsideAllowedRange = isInsideAnyRange(commentRange, allowedRanges);

  const isShebangLine = isShebang(comment);
  const isDirectiveComment = isDirective(comment);
  const isAllowedText = isShebangLine || isDirectiveComment;
  return isAllowedText || isInsideAllowedRange;
}

function reportComment(context: Rule.RuleContext, comment: ESTree.Comment): void {
  const loc = context.sourceCode.getLoc(comment);
  context.report({ loc, messageId: 'comment' });
}

function checkComments(context: Rule.RuleContext, allowedRanges: SourceRange[]): void {
  const comments = context.sourceCode.getAllComments();

  const rejectedComments = comments.filter(
    comment => !isAllowedComment({ context, comment, allowedRanges })
  );
  rejectedComments.forEach(comment => reportComment(context, comment));
}

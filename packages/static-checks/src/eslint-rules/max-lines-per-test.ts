import type { AST, Rule, SourceCode } from 'eslint';
import type * as ESTree from 'estree';

type TestCallback = ESTree.FunctionExpression | ESTree.ArrowFunctionExpression;

interface CheckTarget {
  context: Rule.RuleContext;
  call: ESTree.CallExpression;
  maxLines: number;
}

export function getRootName(callee: ESTree.Expression | ESTree.Super): string {
  if (callee.type === 'Identifier') {
    return callee.name;
  }

  if (callee.type === 'MemberExpression') {
    return getRootName(callee.object);
  }

  if (callee.type === 'CallExpression') {
    return getRootName(callee.callee);
  }

  return '';
}

const maxLinesPerTest: Rule.RuleModule = {
  meta: {
    type: 'suggestion',
    docs: {
      description: 'Limits the lines of code in each it or test callback',
      recommended: false,
    },
    schema: {
      type: 'array',
      items: [{ type: 'integer', minimum: 1 }],
      minItems: 1,
      maxItems: 1,
    },
    messages: {
      tooLong: 'Test has too many lines ({{lineCount}}). Maximum allowed is {{max}}.',
    },
  },

  create(context) {
    const maxLines = readMaxLinesOption(context);

    return {
      CallExpression: call => checkTestCall({ context, call, maxLines }),
    };
  },
};

export default maxLinesPerTest;

function readMaxLinesOption(context: Rule.RuleContext): number {
  return context.options[0];
}

function isFunction(node: ESTree.Node): node is TestCallback {
  return node.type === 'FunctionExpression' || node.type === 'ArrowFunctionExpression';
}

function hasDescribeMember(callee: ESTree.Expression | ESTree.Super): boolean {
  if (callee.type !== 'MemberExpression') {
    return false;
  }

  const isDescribeProperty =
    callee.property.type === 'Identifier' && callee.property.name === 'describe';
  const hasDescribeObject = hasDescribeMember(callee.object);
  return isDescribeProperty || hasDescribeObject;
}

function findTestCallbacks(node: ESTree.CallExpression): TestCallback[] {
  const testFunctions = new Set(['it', 'test']);
  const name = getRootName(node.callee);
  const isTestCall = testFunctions.has(name) && !hasDescribeMember(node.callee);

  if (!isTestCall) {
    return [];
  }

  return node.arguments.filter(isFunction);
}

function getTokenLines(token: AST.Token): number[] {
  const count = token.loc.end.line - token.loc.start.line + 1;
  return Array.from({ length: count }, (_, index) => token.loc.start.line + index);
}

function countCodeLines(sourceCode: SourceCode, node: TestCallback): number {
  const tokens = sourceCode.getTokens(node);
  const lines = new Set(tokens.flatMap(getTokenLines));
  return lines.size;
}

function checkCallback({ context, call, maxLines }: CheckTarget, callback: TestCallback): void {
  const lineCount = countCodeLines(context.sourceCode, callback);

  if (lineCount <= maxLines) {
    return;
  }

  context.report({
    node: call,
    messageId: 'tooLong',
    data: { lineCount: String(lineCount), max: String(maxLines) },
  });
}

function checkTestCall(target: CheckTarget): void {
  const callbacks = findTestCallbacks(target.call);
  callbacks.forEach(callback => checkCallback(target, callback));
}

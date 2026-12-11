import type { Rule } from 'eslint';
import type { BlockStatement, Node } from 'estree';

const MAX_SHORT_LINES = 3;
const TEST_FUNCTIONS = new Set(['describe', 'it', 'test']);
const BLANK_LINES = /\n[^\S\n]*\n(?:[^\S\n]*\n)*/u;

const noBlankLinesInShortFunctions: Rule.RuleModule = {
  meta: {
    type: 'layout',
    docs: {
      description: 'Disallows blank lines in functions with at most three lines',
      recommended: false,
    },
    fixable: 'whitespace',
    schema: [],
    messages: {
      blankLine: 'Remove the blank lines from this function with at most three lines.',
    },
  },
  create(context) {
    return {
      ':function > BlockStatement.body'(body: BlockStatement & Rule.NodeParentExtension) {
        const lineCount = countFilledLines(context, body);
        const isShort = lineCount <= MAX_SHORT_LINES;
        const isTestCallback = isTestFunctionArgument(body.parent);
        if (isShort && !isTestCallback) {
          reportGapsBetweenStatements(context, body);
        }
      },
    };
  },
};

export default noBlankLinesInShortFunctions;

function reportGapsBetweenStatements(context: Rule.RuleContext, body: BlockStatement): void {
  const { sourceCode } = context;
  const statements = body.body;
  for (const [index, statement] of statements.entries()) {
    const next = statements[index + 1];

    if (next === undefined) {
      return;
    }

    const start = sourceCode.getRange(statement)[1];
    const end = sourceCode.getRange(next)[0];
    const gap = sourceCode.text.slice(start, end);
    const replacement = gap.replace(BLANK_LINES, '\n');

    if (replacement !== gap) {
      const loc = sourceCode.getLoc(next);
      context.report({
        loc,
        messageId: 'blankLine',
        fix: fixer => fixer.replaceTextRange([start, end], replacement),
      });
    }
  }
}

function isTestFunctionArgument(functionNode: Rule.Node): boolean {
  const call: Node | null = functionNode.parent;

  if (call?.type !== 'CallExpression') {
    return false;
  }

  const calleeName = toTestCalleeName(call.callee);
  return TEST_FUNCTIONS.has(calleeName);
}

function toTestCalleeName(callee: Node): string {
  if (callee.type === 'Identifier') {
    return callee.name;
  }

  if (callee.type === 'MemberExpression') {
    return toTestCalleeName(callee.object);
  }

  if (callee.type === 'CallExpression') {
    return toTestCalleeName(callee.callee);
  }

  return '';
}

function countFilledLines(context: Rule.RuleContext, body: BlockStatement): number {
  const [start, end] = context.sourceCode.getRange(body);
  const inside = context.sourceCode.text.slice(start + 1, end - 1);
  const lines = inside.split('\n');
  return lines.filter(line => line.trim() !== '').length;
}

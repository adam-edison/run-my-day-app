import type { Rule } from 'eslint';
import type { BlockStatement, Node } from 'estree';

const MAX_SHORT_STATEMENTS = 3;
const TEST_FUNCTIONS = new Set(['describe', 'it', 'test']);
const BLANK_LINES = /\n[^\S\n]*\n(?:[^\S\n]*\n)*/u;

const noBlankLinesInShortFunctions: Rule.RuleModule = {
  meta: {
    type: 'layout',
    docs: {
      description: 'Disallows blank lines in functions with at most three statements',
      recommended: false,
    },
    fixable: 'whitespace',
    schema: [],
    messages: {
      blankLine: 'Remove the blank lines from this function with at most three statements.',
    },
  },
  create(context) {
    return {
      ':function > BlockStatement.body'(body: BlockStatement & Rule.NodeParentExtension) {
        const isShort = body.body.length <= MAX_SHORT_STATEMENTS;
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

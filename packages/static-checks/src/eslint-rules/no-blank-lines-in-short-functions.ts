import type { AST, Rule, SourceCode } from 'eslint';
import type * as ESTree from 'estree';
import assert from 'node:assert';

type FunctionNode =
  ESTree.FunctionDeclaration | ESTree.FunctionExpression | ESTree.ArrowFunctionExpression;

interface SourceLine {
  lineNumber: number;
  text: string;
}

interface BodyLines {
  openLine: number;
  closeLine: number;
}

interface CheckTarget {
  context: Rule.RuleContext;
  node: FunctionNode;
  maxLines: number;
}

const noBlankLinesInShortFunctions: Rule.RuleModule = {
  meta: {
    type: 'layout',
    docs: {
      description: 'Disallows blank lines inside functions with bodies that span few lines of code',
      recommended: false,
    },
    fixable: 'whitespace',
    schema: [{ type: 'integer', minimum: 1 }],
    messages: {
      unexpectedBlankLine:
        'Blank lines are not allowed inside functions with {{max}} or fewer lines of code.',
    },
  },

  create(context) {
    const maxLines = readMaxLinesOption(context);
    const check = (node: FunctionNode): void => checkFunctionNode({ context, node, maxLines });

    return {
      FunctionDeclaration: check,
      FunctionExpression: check,
      ArrowFunctionExpression: check,
    };
  },
};

export default noBlankLinesInShortFunctions;

function readMaxLinesOption(context: Rule.RuleContext): number {
  const defaultMaxLines = 3;
  const option: number | undefined = context.options[0];
  return option ?? defaultMaxLines;
}

function getBlockBodyLines(sourceCode: SourceCode, body: ESTree.BlockStatement): BodyLines {
  const openToken = sourceCode.getFirstToken(body);
  const closeToken = sourceCode.getLastToken(body);
  assert(openToken !== null, 'Expected a block body to start with a brace');
  assert(closeToken !== null, 'Expected a block body to end with a brace');

  return { openLine: openToken.loc.start.line, closeLine: closeToken.loc.start.line };
}

function getInteriorLines(
  sourceCode: SourceCode,
  { openLine, closeLine }: BodyLines
): SourceLine[] {
  const texts = sourceCode.getLines().slice(openLine, closeLine - 1);
  return texts.map((text, index) => ({ lineNumber: openLine + 1 + index, text }));
}

const isBlank = (line: SourceLine): boolean => line.text.trim() === '';

function findBlankLinesInShortBody({ context, node, maxLines }: CheckTarget): SourceLine[] {
  if (node.body.type !== 'BlockStatement') {
    return [];
  }

  const body = getBlockBodyLines(context.sourceCode, node.body);
  const lines = getInteriorLines(context.sourceCode, body);
  const blankLines = lines.filter(isBlank);
  const codeLineCount = lines.length - blankLines.length;

  if (codeLineCount > maxLines) {
    return [];
  }

  return blankLines;
}

function getLineRange(sourceCode: SourceCode, lineNumber: number): AST.Range {
  const start = sourceCode.getIndexFromLoc({ line: lineNumber, column: 0 });
  const end = sourceCode.getIndexFromLoc({ line: lineNumber + 1, column: 0 });
  return [start, end];
}

function reportBlankLine({ context, node, maxLines }: CheckTarget, line: SourceLine): void {
  context.report({
    node,
    loc: {
      start: { line: line.lineNumber, column: 0 },
      end: { line: line.lineNumber, column: line.text.length },
    },
    messageId: 'unexpectedBlankLine',
    data: { max: String(maxLines) },
    fix: fixer => fixer.removeRange(getLineRange(context.sourceCode, line.lineNumber)),
  });
}

function checkFunctionNode(target: CheckTarget): void {
  const blankLines = findBlankLinesInShortBody(target);
  blankLines.forEach(line => reportBlankLine(target, line));
}

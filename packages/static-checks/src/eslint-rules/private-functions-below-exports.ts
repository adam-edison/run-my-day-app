import type { Rule, SourceCode } from 'eslint';
import type * as ESTree from 'estree';

import { isInsideSharedPair, listDirectivePairs } from './directive-pairs';
import { isExportStatement, listExportedNames } from './exported-names';
import { isFunctionStatement, isReadWhileLoading, readFunctionName } from './function-statements';
import type { FunctionStatement } from './function-statements.domain';
import { createMoveFix } from './move-fix';
import type { ProgramTarget, ReportTarget } from './private-functions-below-exports.domain';

const privateFunctionsBelowExports: Rule.RuleModule = {
  meta: {
    type: 'suggestion',
    docs: {
      description: 'Requires private functions below the exported declarations of a file',
      recommended: false,
    },
    fixable: 'code',
    schema: [],
    messages: {
      privateFunctionAboveExport: 'Declare the private function {{name}} below the last export.',
    },
  },

  create(context) {
    return {
      Program: program => checkProgram(context, program),
    };
  },
};

export default privateFunctionsBelowExports;

function checkProgram(context: Rule.RuleContext, program: ESTree.Program): void {
  const exportStatements = program.body.filter(isExportStatement);
  const lastExport = exportStatements.at(-1);

  if (lastExport === undefined) {
    return;
  }

  const privateFunctions = findPrivateFunctionsAbove({ context, program, lastExport });

  const sourceCode = context.sourceCode;
  const isPinned = createPinnedCheck(sourceCode, program);
  const pinnedFunctions = privateFunctions.filter(isPinned);
  const movableFunctions = privateFunctions.filter(statement => !isPinned(statement));

  const fix = createMoveFix({ sourceCode, statements: movableFunctions, lastExport });

  movableFunctions.forEach(statement => reportPrivateFunction({ context, statement, fix }));
  pinnedFunctions.forEach(statement => reportPrivateFunction({ context, statement }));
}

function createPinnedCheck(
  sourceCode: SourceCode,
  program: ESTree.Program
): (statement: FunctionStatement) => boolean {
  const pairs = listDirectivePairs(sourceCode);
  const pairTarget = { sourceCode, pairs, statements: program.body };
  return statement => isInsideSharedPair(pairTarget, statement);
}

function findPrivateFunctionsAbove({
  context,
  program,
  lastExport,
}: ProgramTarget): FunctionStatement[] {
  const lastExportIndex = program.body.indexOf(lastExport);
  const statementsAbove = program.body.slice(0, lastExportIndex);
  const exportedNames = listExportedNames(program.body);

  const functionStatements = statementsAbove.filter(isFunctionStatement);

  const unexported = functionStatements.filter(statement => !isExported(statement, exportedNames));

  return unexported.filter(statement => !isReadWhileLoading(context.sourceCode, statement));
}

function isExported(statement: FunctionStatement, exportedNames: ReadonlySet<string>): boolean {
  const functionName = readFunctionName(statement);
  return exportedNames.has(functionName);
}

function reportPrivateFunction({ context, statement, fix }: ReportTarget): void {
  context.report({
    node: statement,
    messageId: 'privateFunctionAboveExport',
    data: { name: readFunctionName(statement) },
    fix,
  });
}

import type { Scope, SourceCode } from 'eslint';
import type * as ESTree from 'estree';

import type { TopLevelStatement } from './exported-names';

export interface NamedFunctionDeclaration extends ESTree.FunctionDeclaration {
  id: ESTree.Identifier;
}

export interface ArrowFunctionDeclarator extends ESTree.VariableDeclarator {
  id: ESTree.Identifier;
  init: ESTree.ArrowFunctionExpression;
}

export interface ArrowFunctionConst extends ESTree.VariableDeclaration {
  declarations: [ArrowFunctionDeclarator];
}

export type FunctionStatement = NamedFunctionDeclaration | ArrowFunctionConst;

export function isFunctionStatement(statement: TopLevelStatement): statement is FunctionStatement {
  const isFunctionDeclaration = isNamedFunctionDeclaration(statement);
  const isArrowFunction = isArrowFunctionConst(statement);
  return isFunctionDeclaration || isArrowFunction;
}

export function readFunctionName(statement: FunctionStatement): string {
  if (statement.type === 'FunctionDeclaration') {
    return statement.id.name;
  }

  return statement.declarations[0].id.name;
}

export function isReadWhileLoading(sourceCode: SourceCode, statement: FunctionStatement): boolean {
  if (statement.type === 'FunctionDeclaration') {
    return false;
  }

  const variables = sourceCode.getDeclaredVariables(statement);
  return variables.some(variable => variable.references.some(isModuleLevelRead));
}

function isNamedFunctionDeclaration(
  statement: TopLevelStatement
): statement is NamedFunctionDeclaration {
  return statement.type === 'FunctionDeclaration' && statement.id !== null;
}

function isArrowFunctionConst(statement: TopLevelStatement): statement is ArrowFunctionConst {
  if (statement.type !== 'VariableDeclaration') {
    return false;
  }

  const [declarator] = statement.declarations;
  const isSingleConst = statement.kind === 'const' && statement.declarations.length === 1;
  const hasIdentifier = declarator?.id.type === 'Identifier';
  const hasArrowFunction = declarator?.init?.type === 'ArrowFunctionExpression';
  return isSingleConst && hasIdentifier && hasArrowFunction;
}

function isModuleLevelRead(reference: Scope.Reference): boolean {
  const isInsideFunction = reference.from.variableScope.type === 'function';
  const isRead = reference.isRead();
  return isRead && !isInsideFunction;
}

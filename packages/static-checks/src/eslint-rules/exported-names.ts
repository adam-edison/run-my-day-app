import type * as ESTree from 'estree';

import type { ExportStatement, TopLevelStatement } from './exported-names.domain';

export function isExportStatement(statement: TopLevelStatement): statement is ExportStatement {
  const exportTypes = new Set([
    'ExportNamedDeclaration',
    'ExportDefaultDeclaration',
    'ExportAllDeclaration',
  ]);
  return exportTypes.has(statement.type);
}

export function listExportedNames(body: TopLevelStatement[]): Set<string> {
  const names = body.flatMap(listStatementExportNames);
  return new Set(names);
}

function listStatementExportNames(statement: TopLevelStatement): string[] {
  if (statement.type === 'ExportDefaultDeclaration') {
    return listDefaultExportNames(statement);
  }

  if (statement.type !== 'ExportNamedDeclaration') {
    return [];
  }

  if (statement.source) {
    return [];
  }

  return statement.specifiers.flatMap(listLocalNames);
}

function listDefaultExportNames(statement: ESTree.ExportDefaultDeclaration): string[] {
  if (statement.declaration.type !== 'Identifier') {
    return [];
  }

  return [statement.declaration.name];
}

function listLocalNames(specifier: ESTree.ExportSpecifier): string[] {
  if (specifier.local.type !== 'Identifier') {
    return [];
  }

  return [specifier.local.name];
}

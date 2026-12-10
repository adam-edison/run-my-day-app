import type * as ESTree from 'estree';

export type TopLevelStatement = ESTree.Program['body'][number];

export type ExportStatement =
  ESTree.ExportNamedDeclaration | ESTree.ExportDefaultDeclaration | ESTree.ExportAllDeclaration;

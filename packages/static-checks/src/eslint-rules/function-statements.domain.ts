import type * as ESTree from 'estree';

export interface NamedFunctionDeclaration extends ESTree.FunctionDeclaration {
  id: ESTree.Identifier;
}

interface ArrowFunctionDeclarator extends ESTree.VariableDeclarator {
  id: ESTree.Identifier;
  init: ESTree.ArrowFunctionExpression;
}

export interface ArrowFunctionConst extends ESTree.VariableDeclaration {
  declarations: [ArrowFunctionDeclarator];
}

export type FunctionStatement = NamedFunctionDeclaration | ArrowFunctionConst;

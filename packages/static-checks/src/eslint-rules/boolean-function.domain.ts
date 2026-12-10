import type { Rule } from 'eslint';
import type * as ESTree from 'estree';

export type FunctionNode = (
  ESTree.FunctionDeclaration | ESTree.FunctionExpression | ESTree.ArrowFunctionExpression
) &
  Rule.NodeParentExtension;

export interface FunctionWithReturnType {
  returnType?: { typeAnnotation: { type: string } };
}

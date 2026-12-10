import type { Rule } from 'eslint';
import type * as ESTree from 'estree';

import type { FunctionNode } from './boolean-function.domain';

export type ReturnNode = ESTree.ReturnStatement & Rule.NodeParentExtension;

export interface FunctionCheck {
  context: Rule.RuleContext;
  node: FunctionNode;
  booleanReturnFunctions: Set<Rule.Node>;
}

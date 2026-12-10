import type { Rule } from 'eslint';

export interface TypeDeclarationNode {
  id: { name: string };
}

export interface SchemaTypeAlias {
  typeAnnotation: { typeArguments: { params: [{ exprName: { name: string } }] } };
}

export interface TypeAllowance {
  context: Rule.RuleContext;
  node: Rule.Node;
  allowedDeclarations: Set<object>;
}

export interface TypeDeclarationReport {
  context: Rule.RuleContext;
  declarations: TypeDeclarationNode[];
  allowedDeclarations: Set<object>;
  constructorInputs: Set<object>;
}

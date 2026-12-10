import type { Rule, Scope } from 'eslint';

import type {
  SchemaTypeAlias,
  TypeAllowance,
  TypeDeclarationNode,
  TypeDeclarationReport,
} from './require-types-in-domain-file.domain';

const typeDeclaration = ':matches(TSInterfaceDeclaration, TSTypeAliasDeclaration)';
const allowedFileSuffixes = ['.domain.ts', '.container.ts', '.router.ts', '.middleware.ts'];
const outsideAugmentation =
  ':not(TSModuleDeclaration:matches([kind="global"], [kind="module"][declare=true][id.type="Literal"]) *)';
const tableQuery = 'TSTypeQuery[exprName.right.name=/^\\$infer(Select|Insert)$/]';
const schemaTypeSelector = [
  'TSTypeAliasDeclaration',
  '[typeAnnotation.type="TSTypeReference"]',
  '[typeAnnotation.typeName.left.name="z"]',
  '[typeAnnotation.typeName.right.name=/^(infer|input|output)$/]',
  '[typeAnnotation.typeArguments.params.0.type="TSTypeQuery"]',
  '[typeAnnotation.typeArguments.params.0.exprName.type="Identifier"]',
].join('');
const constructorFunction =
  'MethodDefinition[kind="constructor"] > :matches(FunctionExpression, TSEmptyBodyFunctionExpression)';
const parameterPattern = ':matches(Identifier, ObjectPattern, ArrayPattern, RestElement)';
const wholeAnnotationName = 'TSTypeAnnotation > TSTypeReference > Identifier.typeName';

const constructorInputNames = [
  `${constructorFunction} > ${parameterPattern}.params > ${wholeAnnotationName}`,
  `${constructorFunction} > AssignmentPattern.params > ${parameterPattern}.left > ${wholeAnnotationName}`,
  `${constructorFunction} > TSParameterProperty.params > Identifier.parameter > ${wholeAnnotationName}`,
  `${constructorFunction} > TSParameterProperty.params > AssignmentPattern.parameter > Identifier.left > ${wholeAnnotationName}`,
].join(', ');

const requireTypesInDomainFile: Rule.RuleModule = {
  meta: {
    type: 'suggestion',
    docs: {
      description: 'Requires interfaces and type aliases to be declared in .domain.ts files',
      recommended: false,
    },
    schema: [],
    messages: {
      requireTypesInDomainFile: 'Declare "{{name}}" in a .domain.ts file.',
    },
  },

  create(context) {
    if (isExemptFile(context.filename)) {
      return {};
    }

    const declarations: TypeDeclarationNode[] = [];
    const allowedDeclarations = new Set<object>();
    const constructorInputs = new Set<object>();

    return {
      [`${typeDeclaration}${outsideAugmentation}`]: (node: Rule.Node) =>
        declarations.push(node as unknown as TypeDeclarationNode),
      [constructorInputNames]: (node: Rule.Node) => constructorInputs.add(node),
      [`TSTypeAliasDeclaration:has(${tableQuery})`]: (node: Rule.Node) =>
        addTableType({ context, node, allowedDeclarations }),
      [schemaTypeSelector]: (node: Rule.Node) =>
        addSchemaType({ context, node, allowedDeclarations }),
      'Program:exit': () =>
        reportDeclarations({ context, declarations, allowedDeclarations, constructorInputs }),
    };
  },
};

export default requireTypesInDomainFile;

function isExemptFile(filename: string): boolean {
  const isAllowedFile = allowedFileSuffixes.some(suffix => filename.endsWith(suffix));
  const isTestFixture = /(?:^|[\\/])(?:tests|e2e)[\\/]_fixtures[\\/]/.test(filename);
  return isAllowedFile || isTestFixture;
}

function addSchemaType({ context, node, allowedDeclarations }: TypeAllowance): void {
  const alias = node as unknown as SchemaTypeAlias;
  const schemaName = alias.typeAnnotation.typeArguments.params[0].exprName.name;
  const aliasScope = context.sourceCode.getScope(node);
  const bindings = listBindings(aliasScope, schemaName);
  const nearestBinding = bindings.slice(0, 1);

  if (!nearestBinding.some(isTopLevelConst)) {
    return;
  }

  allowedDeclarations.add(node);
}

function listBindings(aliasScope: Scope.Scope, name: string): Scope.Variable[] {
  const scopeChain: Scope.Scope[] = [];
  for (let scope: Scope.Scope | null = aliasScope; scope; scope = scope.upper) {
    scopeChain.push(scope);
  }

  const namedVariables = scopeChain.map(scope => scope.set.get(name));
  const existing = namedVariables.filter(variable => variable !== undefined);
  return existing.filter(hasValueDefinition);
}

function hasValueDefinition(variable: Scope.Variable): boolean {
  const typeOnlyKinds: string[] = ['Type'];
  return variable.defs.some(definition => !typeOnlyKinds.includes(definition.type));
}

function isTopLevelConst(variable: Scope.Variable): boolean {
  const isTopLevel = ['global', 'module'].includes(variable.scope.type);
  const hasConstDefinition = variable.defs.some(isConstDefinition);
  return isTopLevel && hasConstDefinition;
}

function isConstDefinition(definition: Scope.Definition): boolean {
  const declaration = definition.parent;
  return declaration?.type === 'VariableDeclaration' && declaration.kind === 'const';
}

function addTableType({ context, node, allowedDeclarations }: TypeAllowance): void {
  if (!context.filename.endsWith('.repository.ts')) {
    return;
  }

  allowedDeclarations.add(node);
}

function findConstructorTypes(scopes: Scope.Scope[], constructorInputs: Set<object>): object[] {
  const variables = scopes.flatMap(scope => scope.variables);
  const inputTypes = variables.filter(variable =>
    variable.references.some(reference => constructorInputs.has(reference.identifier))
  );
  return inputTypes.flatMap(variable => variable.defs.map(definition => definition.node));
}

function reportDeclarations({
  context,
  declarations,
  allowedDeclarations,
  constructorInputs,
}: TypeDeclarationReport): void {
  const scopes = context.sourceCode.scopeManager.scopes;
  const inputTypes = findConstructorTypes(scopes, constructorInputs);
  inputTypes.forEach(declaration => allowedDeclarations.add(declaration));
  const misplaced = declarations.filter(declaration => !allowedDeclarations.has(declaration));
  misplaced.forEach(declaration =>
    context.report({
      node: declaration.id as unknown as Rule.Node,
      messageId: 'requireTypesInDomainFile',
      data: { name: declaration.id.name },
    })
  );
}

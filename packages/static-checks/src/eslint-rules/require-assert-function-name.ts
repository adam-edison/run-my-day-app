import { createSelectorRule } from './selector-rule';

const assertsReturnType = '[returnType.typeAnnotation.asserts=true]';
const notAssertName = '!=/^assert([A-Z]|$)/]';
const functionValue =
  ':matches(ArrowFunctionExpression, FunctionExpression, TSEmptyBodyFunctionExpression)';

const selectors = [
  `:matches(FunctionDeclaration, TSDeclareFunction)${assertsReturnType}[id.name${notAssertName}`,
  `:matches(MethodDefinition, PropertyDefinition, Property)[key.name${notAssertName} > ` +
    `${functionValue}${assertsReturnType}`,
  `VariableDeclarator[id.name${notAssertName} > ${functionValue}${assertsReturnType}`,
  `TSMethodSignature${assertsReturnType}[key.name${notAssertName}`,
  `TSPropertySignature[key.name${notAssertName} > TSTypeAnnotation > ` +
    `TSFunctionType${assertsReturnType}`,
];

const requireAssertFunctionName = createSelectorRule(
  'Requires the assert prefix on a function with an asserts return type',
  [
    {
      selector: selectors.join(', '),
      message: 'A function with an asserts return type must have a name that starts with assert.',
    },
  ]
);

export default requireAssertFunctionName;

import { FUNCTION_NAME_MESSAGE, FUNCTION_NAME_PATTERN } from './function-names';

const ternaryRestrictions = [
  {
    selector: 'CallExpression > ConditionalExpression',
    message: 'Ternary arguments are not allowed. Extract to a variable.',
  },
  {
    selector: 'ConditionalExpression > :not(Identifier, Literal)',
    message: 'Ternary slots must be variables or literals only.',
  },
];

export const sourceRestrictions = [
  {
    selector: 'LogicalExpression[operator="??"] LogicalExpression[operator="??"]',
    message: 'No chained nullish coalescing. Extract to variables.',
  },
  {
    selector: 'LogicalExpression[operator="||"] LogicalExpression[operator="||"]',
    message: 'No chained logical OR. Extract to variables.',
  },
  {
    selector: 'ReturnStatement > LogicalExpression CallExpression',
    message: 'No function calls in logical return expressions. Extract to a variable.',
  },
  {
    selector: 'IfStatement IfStatement',
    message: 'Nested if statements are not allowed. Use early returns or extract functions.',
  },
  {
    selector: 'IfStatement > LogicalExpression:has(CallExpression)',
    message: 'No function calls in compound if conditions. Extract to variables.',
  },
  {
    selector: 'CallExpression > CallExpression > CallExpression > CallExpression',
    message:
      'Too many nested function calls as arguments. Extract intermediate results into variables.',
  },
  {
    selector: `VariableDeclarator[init.type="ArrowFunctionExpression"][id.name!=/${FUNCTION_NAME_PATTERN}/]`,
    message: FUNCTION_NAME_MESSAGE,
  },
  {
    selector: ':function[generator=true]',
    message: 'Generator functions are not allowed. Return an array instead.',
  },
  {
    selector: 'YieldExpression',
    message: 'Yield expressions are not allowed. Add each value to an array instead.',
  },
  ...ternaryRestrictions,
];

export const requestParsingRestrictions = [
  {
    selector: 'CallExpression > MemberExpression.callee[property.name=/^(parse|safeParse)$/]',
    message: 'Parse the request in the request file of the feature.',
  },
];

const emptyReturnMessage =
  'Do not return null or undefined. Return an empty list, throw an error, or restructure the data.';

const emptyKeywords = ':matches(TSNullKeyword, TSUndefinedKeyword)';
const returnType = ':matches(:function, TSMethodSignature) > TSTypeAnnotation.returnType';

export const emptyReturnRestrictions = [
  {
    selector: `${returnType} > ${emptyKeywords}, ${returnType} > :not(TSTypePredicate) ${emptyKeywords}`,
    message: emptyReturnMessage,
  },
  {
    selector: 'ReturnStatement > :matches(Literal[raw="null"], Identifier[name="undefined"])',
    message: emptyReturnMessage,
  },
];

export const layerClassRestrictions = [
  {
    selector: 'Program:not(:has(ClassDeclaration))',
    message: 'Add a class to the service, controller, repository, router, or client file.',
  },
];

export const testRestrictions = [
  {
    selector: 'IfStatement',
    message: 'If statements are not allowed in test files. Use node assert instead.',
  },
  {
    selector: 'ConditionalExpression',
    message: 'Ternary expressions are not allowed in test files. Use node assert instead.',
  },
  {
    selector: 'SwitchStatement',
    message: 'Switch statements are not allowed in test files. Use node assert instead.',
  },
  {
    selector: 'LogicalExpression',
    message: 'The &&, ||, and ?? operators are not allowed in test files. Use node assert instead.',
  },
  {
    selector:
      'CallExpression > CallExpression.arguments, CallExpression > AwaitExpression.arguments > CallExpression',
    message: 'Store the call result in a variable before passing the result to another call.',
  },
  {
    selector: 'CallExpression[callee.name="expect"] > :function.arguments',
    message: 'Store the callback in a variable before passing the callback to expect.',
  },
  {
    selector:
      'CallExpression > MemberExpression.callee[object.name=/^(it|test|describe)$/][property.name=/^(each|for)$/]',
    message:
      'Parameterized tests are not allowed. Loop over the inputs with one expect.soft for a pure function, or write one it block per input.',
  },
];

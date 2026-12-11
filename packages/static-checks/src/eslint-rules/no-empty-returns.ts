import { createSelectorRule } from './selector-rule';

const emptyReturnMessage =
  'Do not return null or undefined. Return an empty list, throw an error, or restructure the data.';

const emptyKeywords = ':matches(TSNullKeyword, TSUndefinedKeyword)';
const returnType = ':matches(:function, TSMethodSignature) > TSTypeAnnotation.returnType';

const noEmptyReturns = createSelectorRule('Disallows functions that return null or undefined', [
  {
    selector:
      `${returnType} > ${emptyKeywords}, ` +
      `${returnType} > :not(TSTypePredicate) ${emptyKeywords}`,
    message: emptyReturnMessage,
  },
  {
    selector: 'ReturnStatement > :matches(Literal[raw="null"], Identifier[name="undefined"])',
    message: emptyReturnMessage,
  },
]);

export default noEmptyReturns;

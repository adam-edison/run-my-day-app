import maxLinesPerTest from './max-lines-per-test';
import noAbbreviatedUnits from './no-abbreviated-units';
import noBlankLinesInShortFunctions from './no-blank-lines-in-short-functions';
import noCodeInDescribeBody from './no-code-in-describe-body';
import noColorValues from './no-color-values';
import noComments from './no-comments';
import noEmptyReturns from './no-empty-returns';
import noRecordOrRowTypeNames from './no-record-or-row-type-names';
import noRestrictedTestSyntax from './no-restricted-test-syntax';
import noVagueNameNouns from './no-vague-name-nouns';
import noWithoutTypeNames from './no-without-type-names';
import privateFunctionsBelowExports from './private-functions-below-exports';
import requireBooleanFunctionName from './require-boolean-function-name';
import requireDescribeCondition from './require-describe-condition';
import requireDestructuredParams from './require-destructured-params';
import requireLayerClass from './require-layer-class';
import requireLiteralLogMessage from './require-literal-log-message';

export const localPlugin = {
  rules: {
    'max-lines-per-test': maxLinesPerTest,
    'no-abbreviated-units': noAbbreviatedUnits,
    'no-blank-lines-in-short-functions': noBlankLinesInShortFunctions,
    'no-code-in-describe-body': noCodeInDescribeBody,
    'no-color-values': noColorValues,
    'no-comments': noComments,
    'no-empty-returns': noEmptyReturns,
    'no-record-or-row-type-names': noRecordOrRowTypeNames,
    'no-restricted-test-syntax': noRestrictedTestSyntax,
    'no-vague-name-nouns': noVagueNameNouns,
    'no-without-type-names': noWithoutTypeNames,
    'private-functions-below-exports': privateFunctionsBelowExports,
    'require-boolean-function-name': requireBooleanFunctionName,
    'require-describe-condition': requireDescribeCondition,
    'require-destructured-params': requireDestructuredParams,
    'require-layer-class': requireLayerClass,
    'require-literal-log-message': requireLiteralLogMessage,
  },
};

import noBlankLinesInShortFunctions from './no-blank-lines-in-short-functions';
import noCodeInDescribeBody from './no-code-in-describe-body';
import noColorValues from './no-color-values';
import noComments from './no-comments';
import noEmptyReturns from './no-empty-returns';
import noHelpersInTestFiles from './no-helpers-in-test-files';
import noImmediateReturnOfVariable from './no-immediate-return-of-variable';
import noLongStringLines from './no-long-string-lines';
import noMachineParams from './no-machine-params';
import noMachineProvide from './no-machine-provide';
import noNestedCalls from './no-nested-calls';
import noNestedFunctionDeclarations from './no-nested-function-declarations';
import noWrappedStringValues from './no-wrapped-string-values';
import noSwitch from './no-switch';
import privateFunctionsBelowExports from './private-functions-below-exports';
import requireAssertFunctionName from './require-assert-function-name';
import requireBooleanFunctionName from './require-boolean-function-name';
import requireErrorFile from './require-error-file';
import requireLayerClass from './require-layer-class';
import requireLayerFileSuffix from './require-layer-file-suffix';
import requireLiteralLogMessage from './require-literal-log-message';
import requireTypesInDomainFile from './require-types-in-domain-file';

export const localPlugin = {
  rules: {
    'no-blank-lines-in-short-functions': noBlankLinesInShortFunctions,
    'no-code-in-describe-body': noCodeInDescribeBody,
    'no-color-values': noColorValues,
    'no-comments': noComments,
    'no-empty-returns': noEmptyReturns,
    'no-helpers-in-test-files': noHelpersInTestFiles,
    'no-immediate-return-of-variable': noImmediateReturnOfVariable,
    'no-long-string-lines': noLongStringLines,
    'no-machine-params': noMachineParams,
    'no-machine-provide': noMachineProvide,
    'no-nested-calls': noNestedCalls,
    'no-nested-function-declarations': noNestedFunctionDeclarations,
    'no-wrapped-string-values': noWrappedStringValues,
    'no-switch': noSwitch,
    'private-functions-below-exports': privateFunctionsBelowExports,
    'require-assert-function-name': requireAssertFunctionName,
    'require-boolean-function-name': requireBooleanFunctionName,
    'require-error-file': requireErrorFile,
    'require-layer-class': requireLayerClass,
    'require-layer-file-suffix': requireLayerFileSuffix,
    'require-literal-log-message': requireLiteralLogMessage,
    'require-types-in-domain-file': requireTypesInDomainFile,
  },
};

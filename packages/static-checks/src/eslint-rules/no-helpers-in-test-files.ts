import { createSelectorRule } from './selector-rule';

const testHelperMessage =
  'Move the helper into a fixture file. ' +
  'A test file contains only imports, constants, hooks, and describe blocks.';

const noHelpersInTestFiles = createSelectorRule(
  'Disallows top-level functions, classes, interfaces, and type aliases in test files',
  [
    {
      selector:
        ':matches(Program, ExportNamedDeclaration, ExportDefaultDeclaration) > ' +
        ':matches(:function, ClassDeclaration, TSInterfaceDeclaration, TSTypeAliasDeclaration)',
      message: testHelperMessage,
    },
    {
      selector:
        ':matches(Program, ExportNamedDeclaration) > VariableDeclaration ' +
        '> VariableDeclarator > :function.init',
      message: testHelperMessage,
    },
  ]
);

export default noHelpersInTestFiles;

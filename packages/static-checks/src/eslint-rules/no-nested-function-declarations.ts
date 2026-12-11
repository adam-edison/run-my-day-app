import { createSelectorRule } from './selector-rule';

const noNestedFunctionDeclarations = createSelectorRule('Disallows nested function declarations', [
  {
    selector: ':function FunctionDeclaration',
    message:
      'Move this function out: make it a private method or a module-level function, ' +
      'and pass it what it needs.',
  },
]);

export default noNestedFunctionDeclarations;

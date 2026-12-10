import { createSelectorRule } from './selector-rule';

const requireErrorFile = createSelectorRule('Requires each error class to be in an error file', [
  {
    selector: 'ClassDeclaration[superClass.name=/Error$/]',
    message: 'Move the error class to the error file of the feature.',
  },
]);

export default requireErrorFile;

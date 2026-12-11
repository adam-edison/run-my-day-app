import { createSelectorRule } from './selector-rule';

const requireLayerClass = createSelectorRule(
  'Requires a class in a service, controller, repository, router, client, or middleware file',
  [
    {
      selector: 'Program:not(:has(ClassDeclaration))',
      message: 'Add the class that matches the file name suffix, such as a service class.',
    },
  ]
);

export default requireLayerClass;

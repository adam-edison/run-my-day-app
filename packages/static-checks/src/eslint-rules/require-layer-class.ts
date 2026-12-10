import { createSelectorRule } from './selector-rule';

const requireLayerClass = createSelectorRule(
  'Requires a class in a service, controller, repository, router, client, or middleware file',
  [
    {
      selector: 'Program:not(:has(ClassDeclaration))',
      message:
        'Add a class to the service, controller, repository, router, client, or middleware file.',
    },
  ]
);

export default requireLayerClass;

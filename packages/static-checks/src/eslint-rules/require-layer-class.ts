import { layerClassRestrictions } from '../syntax-restrictions';
import { createSelectorRule } from './selector-rule';

const requireLayerClass = createSelectorRule(
  'Requires a class in a service, controller, repository, router, or client file',
  layerClassRestrictions
);

export default requireLayerClass;

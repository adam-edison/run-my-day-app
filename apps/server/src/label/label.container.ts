import { asClass } from 'awilix';

import type { AppContainer } from '../app.container';
import { LabelController } from './label.controller';
import type { LabelRepositoryInterface, LabelServiceInterface } from './label.domain';
import { LabelRepository } from './label.repository';
import { LabelService } from './label.service';

export interface LabelServices {
  labelController: LabelController;
  labelService: LabelServiceInterface;
  labelRepository: LabelRepositoryInterface;
}

export function addLabelServices(container: AppContainer): void {
  container.register({
    labelController: asClass(LabelController).singleton(),
    labelService: asClass(LabelService).scoped(),
    labelRepository: asClass(LabelRepository).scoped(),
  });
}

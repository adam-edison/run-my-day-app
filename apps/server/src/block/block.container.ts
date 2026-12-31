import { asClass } from 'awilix';

import type { AppContainer } from '../app.container';
import { BlockController } from './block.controller';
import type { BlockRepositoryInterface, BlockServiceInterface } from './block.domain';
import { BlockRepository } from './block.repository';
import { BlockService } from './block.service';

export interface BlockServices {
  blockController: BlockController;
  blockService: BlockServiceInterface;
  blockRepository: BlockRepositoryInterface;
}

export function addBlockServices(container: AppContainer): void {
  container.register({
    blockController: asClass(BlockController).singleton(),
    blockService: asClass(BlockService).scoped(),
    blockRepository: asClass(BlockRepository).scoped(),
  });
}

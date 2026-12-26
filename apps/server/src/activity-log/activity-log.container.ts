import { asClass } from 'awilix';

import type { AppContainer } from '../app.container';
import { ActivityLogController } from './activity-log.controller';
import type {
  ActivityLogRepositoryInterface,
  ActivityLogServiceInterface,
  DerivedIdClientInterface,
  GroupEditLogServiceInterface,
  ItemEditLogServiceInterface,
  StepEditLogServiceInterface,
  TaskEditLogServiceInterface,
} from './activity-log.domain';
import { ActivityLogRepository } from './activity-log.repository';
import { ActivityLogService } from './activity-log.service';
import { DerivedIdClient } from './derived-id.client';
import { GroupEditLogService } from './group-edit-log.service';
import { ItemEditLogService } from './item-edit-log.service';
import { StepEditLogService } from './step-edit-log.service';
import { TaskEditLogService } from './task-edit-log.service';

export interface ActivityLogServices {
  activityLogController: ActivityLogController;
  activityLogService: ActivityLogServiceInterface;
  activityLogRepository: ActivityLogRepositoryInterface;
  stepEditLogService: StepEditLogServiceInterface;
  groupEditLogService: GroupEditLogServiceInterface;
  taskEditLogService: TaskEditLogServiceInterface;
  itemEditLogService: ItemEditLogServiceInterface;
  derivedIdClient: DerivedIdClientInterface;
}

export function addActivityLogServices(container: AppContainer): void {
  container.register({
    activityLogController: asClass(ActivityLogController).singleton(),
    activityLogService: asClass(ActivityLogService).scoped(),
    activityLogRepository: asClass(ActivityLogRepository).scoped(),
    stepEditLogService: asClass(StepEditLogService).scoped(),
    groupEditLogService: asClass(GroupEditLogService).scoped(),
    taskEditLogService: asClass(TaskEditLogService).scoped(),
    itemEditLogService: asClass(ItemEditLogService).scoped(),
    derivedIdClient: asClass(DerivedIdClient).singleton(),
  });
}

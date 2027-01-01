import { asClass } from 'awilix';

import { ActivityLogRepository } from './activity-log/activity-log.repository';
import { ActivityLogService } from './activity-log/activity-log.service';
import { AppliedChangeRepository } from './applied-change/applied-change.repository';
import { AppliedChangeService } from './applied-change/applied-change.service';
import { DayAndTimeRepository } from './day-and-time/day-and-time.repository';
import { DayAndTimeService } from './day-and-time/day-and-time.service';
import { RoutineRepository } from './routine/routine.repository';
import { RoutineService } from './routine/routine.service';
import { StepGroupRepository } from './task/step-group.repository';
import { StepSoundRepository } from './task/step-sound.repository';
import { TaskTagRepository } from './task/task-tag.repository';
import { TaskRepository } from './task/task.repository';
import { DerivedIdClient } from './activity-log/derived-id.client';
import { ItemEditLogService } from './activity-log/item-edit-log.service';
import { GroupEditLogService } from './activity-log/group-edit-log.service';
import { StepEditLogService } from './activity-log/step-edit-log.service';
import { TaskEditLogService } from './activity-log/task-edit-log.service';
import { TaskEditRefusalService } from './task/task-edit-refusal.service';
import { TaskProgressService } from './task/task-progress.service';
import { CompletionUndoService } from './task/completion-undo.service';
import { TaskRecurrenceService } from './task/task-recurrence.service';
import { OpenTaskLockService } from './task/open-task-lock.service';
import { TaskService } from './task/task.service';
import { TaskImageRepository } from './task-image/task-image.repository';
import { TaskImageService } from './task-image/task-image.service';
import type { AppContainer } from './app.container';

export function addRequestServices(container: AppContainer): void {
  container.register({
    appliedChangeService: asClass(AppliedChangeService).scoped(),
    appliedChangeRepository: asClass(AppliedChangeRepository).scoped(),
    taskService: asClass(TaskService).scoped(),
    openTaskLockService: asClass(OpenTaskLockService).scoped(),
    taskEditRefusalService: asClass(TaskEditRefusalService).scoped(),
    taskProgressService: asClass(TaskProgressService).scoped(),
    completionUndoService: asClass(CompletionUndoService).scoped(),
    taskRecurrenceService: asClass(TaskRecurrenceService).scoped(),
    stepEditLogService: asClass(StepEditLogService).scoped(),
    groupEditLogService: asClass(GroupEditLogService).scoped(),
    taskEditLogService: asClass(TaskEditLogService).scoped(),
    itemEditLogService: asClass(ItemEditLogService).scoped(),
    derivedIdClient: asClass(DerivedIdClient).singleton(),
    stepGroupRepository: asClass(StepGroupRepository).scoped(),
    stepSoundRepository: asClass(StepSoundRepository).scoped(),
    taskTagRepository: asClass(TaskTagRepository).scoped(),
    taskRepository: asClass(TaskRepository).scoped(),
    taskImageService: asClass(TaskImageService).scoped(),
    taskImageRepository: asClass(TaskImageRepository).scoped(),
    routineService: asClass(RoutineService).scoped(),
    routineRepository: asClass(RoutineRepository).scoped(),
    activityLogService: asClass(ActivityLogService).scoped(),
    activityLogRepository: asClass(ActivityLogRepository).scoped(),
    dayAndTimeService: asClass(DayAndTimeService).scoped(),
    dayAndTimeRepository: asClass(DayAndTimeRepository).scoped(),
  });
}

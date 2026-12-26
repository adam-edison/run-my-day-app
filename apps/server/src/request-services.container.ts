import { asClass } from 'awilix';

import { AppliedChangeRepository } from './applied-change/applied-change.repository';
import { AppliedChangeService } from './applied-change/applied-change.service';
import { DayAndTimeRepository } from './day-and-time/day-and-time.repository';
import { DayAndTimeService } from './day-and-time/day-and-time.service';
import { RoutineRepository } from './routine/routine.repository';
import { RoutineService } from './routine/routine.service';
import { StepGroupRepository } from './task/step-group.repository';
import { TaskRepository } from './task/task.repository';
import { TaskEditRefusalService } from './task/task-edit-refusal.service';
import { TaskProgressService } from './task/task-progress.service';
import { CompletionUndoService } from './task/completion-undo.service';
import { TaskRecurrenceService } from './task/task-recurrence.service';
import { OpenTaskLockService } from './task/open-task-lock.service';
import { TaskService } from './task/task.service';
import { TaskImageRepository } from './task-image/task-image.repository';
import { TaskImageService } from './task-image/task-image.service';
import { TaskViewRepository } from './task-view/task-view.repository';
import { TaskViewService } from './task-view/task-view.service';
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
    stepGroupRepository: asClass(StepGroupRepository).scoped(),
    taskRepository: asClass(TaskRepository).scoped(),
    taskImageService: asClass(TaskImageService).scoped(),
    taskImageRepository: asClass(TaskImageRepository).scoped(),
    routineService: asClass(RoutineService).scoped(),
    routineRepository: asClass(RoutineRepository).scoped(),
    taskViewService: asClass(TaskViewService).scoped(),
    taskViewRepository: asClass(TaskViewRepository).scoped(),
    dayAndTimeService: asClass(DayAndTimeService).scoped(),
    dayAndTimeRepository: asClass(DayAndTimeRepository).scoped(),
  });
}

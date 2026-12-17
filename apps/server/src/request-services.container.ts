import { asClass } from 'awilix';

import { ActivityLogRepository } from './activity-log/activity-log.repository';
import { ActivityLogService } from './activity-log/activity-log.service';
import { DayAndTimeRepository } from './day-and-time/day-and-time.repository';
import { DayAndTimeService } from './day-and-time/day-and-time.service';
import { RoutineRepository } from './routine/routine.repository';
import { RoutineService } from './routine/routine.service';
import { TaskRepository } from './task/task.repository';
import { EditEventIdClient } from './activity-log/edit-event-id.client';
import { StepEditLogService } from './activity-log/step-edit-log.service';
import { TaskProgressService } from './task/task-progress.service';
import { TaskRecurrenceService } from './task/task-recurrence.service';
import { TaskReviewRepository } from './task/task-review.repository';
import { TaskReviewService } from './task/task-review.service';
import { TaskService } from './task/task.service';
import { TaskViewRepository } from './task-view/task-view.repository';
import { TaskViewService } from './task-view/task-view.service';
import type { AppContainer } from './app.container';

export function addRequestServices(container: AppContainer): void {
  container.register({
    taskService: asClass(TaskService).scoped(),
    taskProgressService: asClass(TaskProgressService).scoped(),
    taskRecurrenceService: asClass(TaskRecurrenceService).scoped(),
    taskReviewService: asClass(TaskReviewService).scoped(),
    stepEditLogService: asClass(StepEditLogService).scoped(),
    editEventIdClient: asClass(EditEventIdClient).singleton(),
    taskRepository: asClass(TaskRepository).scoped(),
    taskReviewRepository: asClass(TaskReviewRepository).scoped(),
    routineService: asClass(RoutineService).scoped(),
    routineRepository: asClass(RoutineRepository).scoped(),
    taskViewService: asClass(TaskViewService).scoped(),
    taskViewRepository: asClass(TaskViewRepository).scoped(),
    activityLogService: asClass(ActivityLogService).scoped(),
    activityLogRepository: asClass(ActivityLogRepository).scoped(),
    dayAndTimeService: asClass(DayAndTimeService).scoped(),
    dayAndTimeRepository: asClass(DayAndTimeRepository).scoped(),
  });
}

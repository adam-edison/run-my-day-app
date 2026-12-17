import type { TaskScreenState } from '@run-my-day/core/task-screen';
import { View } from 'react-native';

import { InboxList } from '../../inbox-review/components/InboxList.component';
import { useInboxReview } from '../../inbox-review/hooks/use-inbox-review.hook';
import { inboxName, type InboxListView } from '../../inbox-review/inbox-review.domain';
import { Card } from '../../layout/components/Card.component';
import { useScreenCount } from '../../layout/hooks/use-screen-count.hook';
import { TaskViewList } from '../../task-view/components/TaskViewList.component';
import { TaskViewTitle } from '../../task-view/components/TaskViewTitle.component';
import { TaskViewTools } from '../../task-view/components/TaskViewTools.component';
import { useTaskViewPicker } from '../../task-view/hooks/use-task-view-picker.hook';
import type { TaskViewPanelProps } from '../../task-view/task-view.domain';
import { ThemedText } from '../../theme/components/ThemedText.component';
import { useScreenSizeName } from '../../theme/hooks/use-screen-size-name.hook';
import { themedStyles } from '../../theme/themed-styles.hook';
import { spacing } from '../../theme/theme.domain';
import { useTaskScreen } from '../hooks/use-task-screen.hook';
import { DoneAndCanceledSwitch } from './DoneAndCanceledSwitch.component';
import type { TaskListView } from '../task.domain';
import { QuickAddForm } from './QuickAddForm.component';
import { TaskList } from './TaskList.component';
import { TASKS_REFRESH_UNCONFIRMED_MESSAGE, toTaskSaveError } from '../task.messages';

export function TasksScreen() {
  const styles = useStyles();
  const isPhone = useScreenSizeName() === 'phone';
  const {
    state,
    newTask,
    calendarSettings,
    allItems,
    items,
    areDoneAndCanceledShown,
    submitTask,
    refreshTasks,
    showDoneAndCanceled,
    recordReviewedTask,
    removeTask,
  } = useTaskScreen();
  const picker = useTaskViewPicker(allItems, items, state.dayAndTimeHistory);
  const inbox = useInboxReview({
    allItems,
    dayAndTimeHistory: state.dayAndTimeHistory,
    onReviewed: recordReviewedTask,
    onGone: removeTask,
    onChanged: refreshTasks,
  });
  const { isInboxChosen, inboxTasks } = inbox;
  const { chosenName, viewListProps, shownCount } = toInboxPanel(picker, inbox);
  const taskListView = toTaskListView(state, picker.pickedTasks.length, picker.isNarrowed);
  const isLoaded = taskListView !== 'loading' && taskListView !== 'loadFailed';
  useScreenCount(isLoaded ? shownCount : null);

  const card = (
    <Card style={styles.card}>
      {isPhone ? (
        <TaskViewTitle {...viewListProps} chosenName={chosenName} />
      ) : (
        <ThemedText role="heading" aria-level={2} variant="sectionTitle">
          {chosenName}
        </ThemedText>
      )}
      <QuickAddForm
        draft={state.draft}
        titleError={state.titleError}
        dueError={state.dueError}
        saveError={toTaskSaveError(state.saveRejection)}
        canAddTask={state.phase === 'ready' || state.phase === 'saving'}
        isSaving={state.phase === 'saving'}
        unconfirmedSave={
          state.phase === 'saveUnconfirmed'
            ? {
                message: TASKS_REFRESH_UNCONFIRMED_MESSAGE,
                actionTitle: 'Refresh tasks',
                onAction: refreshTasks,
              }
            : null
        }
        calendarSettings={calendarSettings}
        onChangeTitle={newTask.changeTitle}
        onChangeStatus={newTask.changeStatus}
        onChangePriority={newTask.changePriority}
        onChangeDue={newTask.changeDue}
        onAddTask={submitTask}
        closeLabel="Clear"
        onClose={newTask.discard}
      />
      {isInboxChosen ? (
        <InboxList
          view={toInboxListView(state, inboxTasks.length)}
          tasks={inboxTasks}
          allTasks={allItems}
          reviewingId={inbox.reviewingId}
          problem={inbox.problem}
          isRefreshShown={inbox.isRefreshShown}
          snoozeChoices={inbox.snoozeChoices}
          calendarSettings={calendarSettings}
          onReview={inbox.review}
          onSnoozeAt={inbox.snoozeAt}
          onRetry={inbox.refresh}
        />
      ) : (
        <>
          <TaskViewTools
            search={picker.search}
            conditionCount={picker.conditionCount}
            filterBuilderProps={picker.filterBuilderProps}
            sortListProps={picker.sortListProps}
            saveViewProps={picker.saveViewProps}
            viewAutosaveProps={picker.viewAutosaveProps}
            onSearch={picker.searchTasks}
          />
          {!picker.isQueried && (
            <DoneAndCanceledSwitch isOn={areDoneAndCanceledShown} onChange={showDoneAndCanceled} />
          )}
          <TaskList view={taskListView} tasks={picker.pickedTasks} onRetry={refreshTasks} />
        </>
      )}
    </Card>
  );

  return (
    <View style={isPhone ? styles.stack : styles.columns}>
      {!isPhone && (
        <View style={styles.panel}>
          <TaskViewList {...viewListProps} />
        </View>
      )}
      {card}
    </View>
  );
}

function toInboxPanel(
  picker: ReturnType<typeof useTaskViewPicker>,
  inbox: ReturnType<typeof useInboxReview>
) {
  const { isInboxChosen, inboxTasks } = inbox;
  const viewListProps: TaskViewPanelProps = {
    ...picker.viewListProps,
    inboxCount: inboxTasks.length,
    isInboxChosen,
    onChooseInbox: inbox.chooseInbox,
    onChoose: (id: string | null) => {
      inbox.leaveInbox();
      picker.viewListProps.onChoose(id);
    },
  };
  return {
    viewListProps,
    chosenName: isInboxChosen ? inboxName : picker.chosenName,
    shownCount: isInboxChosen ? inboxTasks.length : picker.pickedTasks.length,
  };
}

function toTaskListView(
  { phase, tasks }: TaskScreenState,
  pickedCount: number,
  isNarrowed: boolean
): TaskListView {
  if (phase === 'loading' || phase === 'loadFailed') {
    return phase;
  }

  if (tasks.length === 0) {
    return 'empty';
  }

  if (pickedCount > 0) {
    return 'tasks';
  }

  if (isNarrowed) {
    return 'noMatch';
  }

  return toHiddenView(tasks);
}

function toHiddenView(tasks: TaskScreenState['tasks']): TaskListView {
  const inboxCount = tasks.filter(task => task.status === 'inbox').length;

  if (inboxCount === 0) {
    return 'allHidden';
  }

  return inboxCount === tasks.length ? 'allInInbox' : 'allInInboxOrFinished';
}

function toInboxListView({ phase }: TaskScreenState, inboxCount: number): InboxListView {
  if (phase === 'loading' || phase === 'loadFailed') {
    return phase;
  }

  return inboxCount === 0 ? 'empty' : 'tasks';
}

const useStyles = themedStyles(() => ({
  stack: { flex: 1 },
  columns: { flexDirection: 'row', alignItems: 'flex-start', gap: spacing.xxl },
  panel: { width: 260, paddingTop: spacing.xxl },
  card: { flex: 1, minWidth: 0 },
}));

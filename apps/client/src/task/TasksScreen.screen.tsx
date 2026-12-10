import { KeyboardAvoidingView, ScrollView, StyleSheet, Text, View } from 'react-native';

import { SignOutButton } from '../authentication/SignOutButton.component';
import { HealthMessage } from '../health/HealthMessage.component';
import { AddTaskForm } from './AddTaskForm.component';
import { TaskList } from './TaskList.component';
import { useTaskScreen } from './use-task-screen.hook';

export function TasksScreen() {
  const { state, changeTitle, submitTask, refreshTasks } = useTaskScreen();

  return (
    <KeyboardAvoidingView behavior="padding" style={styles.screen}>
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <View style={styles.column}>
          <Text role="heading" style={styles.title}>
            Run My Day
          </Text>
          <Text role="heading" aria-level={2}>
            Tasks
          </Text>
          <AddTaskForm
            state={state}
            onChangeTitle={changeTitle}
            onSubmitTask={submitTask}
            onRefreshTasks={refreshTasks}
          />
          <TaskList state={state} onRetry={refreshTasks} />
          <SignOutButton />
          <HealthMessage />
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  content: { alignItems: 'center', padding: 16 },
  column: { width: '100%', maxWidth: 480, gap: 16 },
  title: { fontSize: 24, fontWeight: 'bold' },
});

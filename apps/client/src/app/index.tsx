import { KeyboardAvoidingView, ScrollView, StyleSheet, Text, View } from 'react-native';

import { SignOutButton } from '../authentication/components/SignOutButton.component';
import { HealthMessage } from '../health/components/HealthMessage.component';
import { TasksScreen } from '../task/components/TasksScreen.screen';

export default function Home() {
  return (
    <KeyboardAvoidingView behavior="padding" style={styles.screen}>
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <View style={styles.column}>
          <Text role="heading" style={styles.title}>
            Run My Day
          </Text>
          <TasksScreen />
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

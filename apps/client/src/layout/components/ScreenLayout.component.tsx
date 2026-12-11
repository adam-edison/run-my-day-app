import type { PropsWithChildren } from 'react';
import { KeyboardAvoidingView, ScrollView, StyleSheet, Text, View } from 'react-native';

export function ScreenLayout({ title, children }: PropsWithChildren<{ title: string }>) {
  return (
    <KeyboardAvoidingView behavior="padding" style={styles.screen}>
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <View style={styles.column}>
          <Text role="heading" style={styles.title}>
            {title}
          </Text>
          {children}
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

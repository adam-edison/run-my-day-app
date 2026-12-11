import { Link } from 'expo-router';
import { KeyboardAvoidingView, ScrollView, StyleSheet, Text, View } from 'react-native';

import type { AuthenticationLayoutProps } from './authentication-layout.domain';

export function AuthenticationLayout({
  title,
  children,
  alternateRoute,
  isSending,
}: AuthenticationLayoutProps) {
  return (
    <KeyboardAvoidingView behavior="padding" style={styles.screen}>
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <View role="form" aria-label={title} style={styles.form}>
          <Text role="heading">{title}</Text>
          {children}
          {isSending ? (
            <Text role="link" aria-disabled>
              {alternateRoute.label}
            </Text>
          ) : (
            <Link href={alternateRoute.href}>{alternateRoute.label}</Link>
          )}
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  content: { flexGrow: 1, alignItems: 'center', justifyContent: 'center', padding: 16 },
  form: { width: '100%', maxWidth: 400, gap: 16 },
});

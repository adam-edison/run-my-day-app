import type { ReactNode } from 'react';
import { StyleSheet, Text, View } from 'react-native';

interface AuthenticationLayoutProps {
  title: string;
  children: ReactNode;
}

export function AuthenticationLayout({ title, children }: AuthenticationLayoutProps) {
  return (
    <View style={styles.screen}>
      <View style={styles.form}>
        <Text role="heading">{title}</Text>
        {children}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 16 },
  form: { width: '100%', maxWidth: 400, gap: 16 },
});

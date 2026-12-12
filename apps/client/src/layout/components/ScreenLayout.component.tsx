import { type PropsWithChildren, type ReactNode, useState } from 'react';
import { KeyboardAvoidingView, ScrollView, StyleSheet, View } from 'react-native';

import { ThemedText } from '../../theme/components/ThemedText.component';
import { spacing } from '../../theme/theme.domain';
import { ScreenFooterContext } from '../screen-footer.context';

export function ScreenLayout({ title, children }: PropsWithChildren<{ title: string }>) {
  const [footer, setFooter] = useState<ReactNode>(null);
  const [footerHeight, setFooterHeight] = useState(0);
  const hasFooter = footer !== null;
  const bottomSpace = hasFooter ? spacing.xxxl + footerHeight : spacing.xxxl;

  return (
    <KeyboardAvoidingView behavior="padding" style={styles.screen}>
      <ScrollView
        contentContainerStyle={[styles.content, { paddingBottom: bottomSpace }]}
        keyboardShouldPersistTaps="handled"
      >
        <View style={styles.column}>
          <ThemedText role="heading" variant="pageTitle">
            {title}
          </ThemedText>
          <ScreenFooterContext value={setFooter}>{children}</ScreenFooterContext>
        </View>
      </ScrollView>
      {hasFooter && (
        <View
          style={styles.footer}
          onLayout={event => setFooterHeight(event.nativeEvent.layout.height)}
        >
          <View style={styles.column}>{footer}</View>
        </View>
      )}
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  content: { alignItems: 'center', paddingHorizontal: spacing.lg, paddingTop: spacing.xxxl },
  column: { width: '100%', maxWidth: 560, gap: spacing.xxl },
  footer: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    alignItems: 'center',
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.lg,
  },
});

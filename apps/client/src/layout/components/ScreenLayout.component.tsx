import { type PropsWithChildren, type ReactNode, useMemo, useState } from 'react';
import { KeyboardAvoidingView, ScrollView, StyleSheet, View } from 'react-native';

import { ThemedText } from '../../theme/components/ThemedText.component';
import { spacing } from '../../theme/theme.domain';
import type { ScreenHeaderActions } from '../layout.domain';
import { ScreenSlotsContext } from '../screen-slots.context';

export function ScreenLayout({ title, children }: PropsWithChildren<{ title: string }>) {
  const [footer, setFooter] = useState<ReactNode>(null);
  const [headerActions, setHeaderActions] = useState<ScreenHeaderActions | null>(null);
  const [footerHeight, setFooterHeight] = useState(0);
  const slots = useMemo(() => ({ setFooter, setHeaderActions }), []);
  const hasFooter = footer !== null;
  const bottomSpace = hasFooter ? spacing.xxxl + footerHeight : spacing.xxxl;

  return (
    <KeyboardAvoidingView behavior="padding" style={styles.screen}>
      <ScrollView
        contentContainerStyle={[styles.content, { paddingBottom: bottomSpace }]}
        keyboardShouldPersistTaps="handled"
      >
        <View style={styles.column}>
          <View style={styles.header}>
            {headerActions?.start}
            <ThemedText role="heading" variant="pageTitle" style={styles.title}>
              {title}
            </ThemedText>
            {headerActions?.end}
          </View>
          <ScreenSlotsContext value={slots}>{children}</ScreenSlotsContext>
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
  header: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  title: { flex: 1 },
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

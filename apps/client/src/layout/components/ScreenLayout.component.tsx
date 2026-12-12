import { type ReactNode, useMemo, useState } from 'react';
import { KeyboardAvoidingView, ScrollView, StyleSheet, View } from 'react-native';

import { spacing } from '../../theme/theme.domain';
import type { ScreenHeaderActions, ScreenLayoutProps } from '../layout.domain';
import { ScreenSlotsContext } from '../screen-slots.context';
import { ScreenHeader } from './ScreenHeader.component';

export function ScreenLayout({ title, isAreaPage = false, children }: ScreenLayoutProps) {
  const [footer, setFooter] = useState<ReactNode>(null);
  const [headerActions, setHeaderActions] = useState<ScreenHeaderActions | null>(null);
  const [count, setCount] = useState<number | null>(null);
  const [footerHeight, setFooterHeight] = useState(0);
  const slots = useMemo(() => ({ setFooter, setHeaderActions, setCount }), []);
  const hasFooter = footer !== null;
  const bottomSpace = hasFooter ? spacing.xxxl + footerHeight : spacing.xxxl;

  return (
    <KeyboardAvoidingView behavior="padding" style={styles.screen}>
      <ScrollView
        contentContainerStyle={[styles.content, { paddingBottom: bottomSpace }]}
        keyboardShouldPersistTaps="handled"
      >
        <View style={styles.column}>
          <ScreenHeader
            title={title}
            isAreaPage={isAreaPage}
            count={count}
            actions={headerActions}
          />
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

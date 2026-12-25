import type { SaveStatus } from '@run-my-day/core/task-editor';
import { type ReactNode, useMemo, useState } from 'react';
import { KeyboardAvoidingView, ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useKeyboardVisibility } from '../../layout/hooks/use-keyboard-visibility.hook';
import type { ScreenHeaderActions } from '../../layout/layout.domain';
import { SaveStatusContext } from '../../layout/save-status.context';
import { ScreenSlotsContext } from '../../layout/screen-slots.context';
import { RunBar } from '../../routine-run/components/RunBar.component';
import { themedStyles } from '../../theme/themed-styles.hook';
import { useCurrentPlace } from '../hooks/use-current-place.hook';
import type { ScreenLayoutProps } from '../navigation.domain';
import { ScreenHeader } from './ScreenHeader.component';

export function ScreenLayout({
  title,
  isWide = false,
  breadcrumbs,
  hasList = false,
  hidesRunBar = false,
  children,
}: ScreenLayoutProps) {
  const styles = useStyles();
  const { bottom } = useSafeAreaInsets();
  const { hasBottomBar } = useCurrentPlace();
  const { isKeyboardShown } = useKeyboardVisibility();
  const [footer, setFooter] = useState<ReactNode>(null);
  const [headerActions, setHeaderActions] = useState<ScreenHeaderActions | null>(null);
  const [shownTitle, setTitle] = useState<string | null>(null);
  const [saveStatus, setSaveStatus] = useState<SaveStatus | null>(null);
  const slots = useMemo(() => ({ setFooter, setHeaderActions, setTitle, setSaveStatus }), []);
  const paddingBottom = hasBottomBar || isKeyboardShown ? 0 : bottom;
  const columnStyle = [styles.column, isWide && styles.wideColumn];

  return (
    <KeyboardAvoidingView behavior="padding" style={styles.screen}>
      <View style={[styles.screen, { paddingBottom }]}>
        <ScreenHeader
          title={shownTitle ?? title}
          breadcrumbs={breadcrumbs}
          saveStatus={saveStatus}
          actions={headerActions}
        />
        <ScreenSlotsContext value={slots}>
          {hasList ? (
            <View style={[styles.page, columnStyle]}>{children}</View>
          ) : (
            <ScrollView
              style={styles.page}
              contentContainerStyle={styles.content}
              keyboardShouldPersistTaps="handled"
            >
              <View style={columnStyle}>{children}</View>
            </ScrollView>
          )}
        </ScreenSlotsContext>
        <RunBar isShown={!hidesRunBar} />
        {footer !== null && (
          <View style={styles.footer}>
            <View style={columnStyle}>
              <SaveStatusContext value={saveStatus}>{footer}</SaveStatusContext>
            </View>
          </View>
        )}
      </View>
    </KeyboardAvoidingView>
  );
}

const useStyles = themedStyles(colors => ({
  screen: { flex: 1, backgroundColor: colors.background },
  page: { flex: 1, minHeight: 0, backgroundColor: colors.card },
  content: { flexGrow: 1, paddingBottom: 24 },
  column: { flexGrow: 1, width: '100%', maxWidth: 560, alignSelf: 'center' },
  wideColumn: { maxWidth: 1000 },
  footer: { borderTopWidth: 1, borderColor: colors.border, backgroundColor: colors.background },
}));

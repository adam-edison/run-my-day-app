import { type ReactNode, useMemo, useState } from 'react';
import { KeyboardAvoidingView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useKeyboardVisibility } from '../../layout/hooks/use-keyboard-visibility.hook';
import type {
  ScreenHeaderActions,
  ScreenSaveStatus,
  ScreenToast,
} from '../../layout/layout.domain';
import { ScreenSlotsContext } from '../../layout/screen-slots.context';
import { RunBar } from '../../routine-run/components/RunBar.component';
import { themedStyles } from '../../theme/themed-styles.hook';
import { useHiddenBottomBar } from '../hooks/use-hidden-bottom-bar.hook';
import type { ScreenLayoutProps } from '../navigation.domain';
import { PageBody } from './PageBody.component';
import { ScreenHeader } from './ScreenHeader.component';

export function ScreenLayout({
  title,
  isWide = false,
  breadcrumbs,
  parentName,
  hasList = false,
  hidesRunBar = false,
  children,
}: ScreenLayoutProps) {
  const styles = useStyles();
  const [tools, setTools] = useState<ReactNode>(null);
  const [toast, setToast] = useState<ScreenToast | null>(null);
  const [headerActions, setHeaderActions] = useState<ScreenHeaderActions | null>(null);
  const [shownTitle, setTitle] = useState<string | null>(null);
  const [saveStatus, setSaveStatus] = useState<ScreenSaveStatus | null>(null);
  const slots = useMemo(
    () => ({ setTools, setToast, setHeaderActions, setTitle, setSaveStatus }),
    []
  );
  const hidesBottomBar = hidesRunBar || tools !== null;
  useHiddenBottomBar(hidesBottomBar);
  const paddingBottom = useBottomRoom(hidesBottomBar);
  const columnStyle = [styles.column, isWide && styles.wideColumn];

  return (
    <KeyboardAvoidingView behavior="padding" style={styles.screen}>
      <View style={[styles.screen, { paddingBottom }]}>
        <ScreenHeader
          title={shownTitle ?? title}
          breadcrumbs={breadcrumbs}
          parentName={parentName}
          saveStatus={saveStatus}
          actions={headerActions}
        />
        <ScreenSlotsContext value={slots}>
          <PageBody hasList={hasList} columnStyle={columnStyle} toast={toast}>
            {children}
          </PageBody>
        </ScreenSlotsContext>
        <RunBar isShown={!hidesRunBar} />
        {tools !== null && (
          <View style={styles.tools}>
            <View style={columnStyle}>{tools}</View>
          </View>
        )}
      </View>
    </KeyboardAvoidingView>
  );
}

function useBottomRoom(hidesBottomBar: boolean): number {
  const { bottom } = useSafeAreaInsets();
  const { isKeyboardShown } = useKeyboardVisibility();
  return !hidesBottomBar || isKeyboardShown ? 0 : bottom;
}

const useStyles = themedStyles(colors => ({
  screen: { flex: 1, backgroundColor: colors.background },
  column: { flexGrow: 1, width: '100%', maxWidth: 560, alignSelf: 'center' },
  wideColumn: { maxWidth: 1000 },
  tools: { borderTopWidth: 1, borderColor: colors.border, backgroundColor: colors.background },
}));

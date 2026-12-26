import { KeyboardAvoidingView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useKeyboardVisibility } from '../../layout/hooks/use-keyboard-visibility.hook';
import { SaveStatusContext } from '../../layout/save-status.context';
import { ScreenSlotsContext } from '../../layout/screen-slots.context';
import { RunBar } from '../../routine-run/components/RunBar.component';
import { pageColumn } from '../../layout/layout.domain';
import { themedStyles } from '../../theme/themed-styles.hook';
import { useCurrentPlace } from '../hooks/use-current-place.hook';
import { useScreenParts } from '../hooks/use-screen-parts.hook';
import type { ScreenLayoutProps } from '../navigation.domain';
import { ScreenHeader } from './ScreenHeader.component';
import { ScreenPage } from './ScreenPage.component';

export function ScreenLayout({
  title,
  isWide = false,
  breadcrumbs,
  hasList = false,
  hidesRunBar = false,
  isOnPageColor = false,
  children,
}: ScreenLayoutProps) {
  const styles = useStyles();
  const { bottom } = useSafeAreaInsets();
  const { hasBottomBar } = useCurrentPlace();
  const { isKeyboardShown } = useKeyboardVisibility();
  const { slots, footer, headerActions, shownTitle, titleNote, saveStatus } = useScreenParts();
  const paddingBottom = hasBottomBar || isKeyboardShown ? 0 : bottom;
  const columnStyle = [styles.column, isWide && styles.wideColumn];

  return (
    <KeyboardAvoidingView behavior="padding" style={styles.screen}>
      <View style={[styles.screen, { paddingBottom }]}>
        <ScreenHeader
          title={shownTitle ?? title}
          titleNote={titleNote}
          breadcrumbs={breadcrumbs}
          saveStatus={saveStatus}
          actions={headerActions}
          hasLine={!isOnPageColor}
        />
        <ScreenSlotsContext value={slots}>
          <ScreenPage hasList={hasList} isWide={isWide} isOnPageColor={isOnPageColor}>
            {children}
          </ScreenPage>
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
  column: pageColumn,
  wideColumn: { maxWidth: 1000 },
  footer: { borderTopWidth: 1, borderColor: colors.border, backgroundColor: colors.background },
}));

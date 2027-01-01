import { KeyboardAvoidingView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useKeyboardVisibility } from '../../layout/hooks/use-keyboard-visibility.hook';
import { ScreenSlotsContext } from '../../layout/screen-slots.context';
import { MusicBar } from '../../music-player/components/MusicBar.component';
import { SoundMessage } from '../../announcement/components/SoundMessage.component';
import { MusicMessage } from '../../music-player/components/MusicMessage.component';
import { RunBar } from '../../routine-run/components/RunBar.component';
import { RunElsewhereBars } from '../../routine-run/components/RunElsewhereBars.component';
import { RunMessage } from '../../routine-run/components/RunMessage.component';
import { pageColumn } from '../../layout/layout.domain';
import { themedStyles } from '../../theme/themed-styles.hook';
import { useHiddenBottomBar } from '../hooks/use-hidden-bottom-bar.hook';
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
  hidesBottomBar = false,
  isOnPageColor = false,
  children,
}: ScreenLayoutProps) {
  const styles = useStyles();
  const { slots, tools, toast, headerActions, shownTitle, titleNote, saveStatus } =
    useScreenParts();
  const isBottomBarHidden = hidesBottomBar || tools !== null;
  useHiddenBottomBar(isBottomBarHidden);
  const paddingBottom = useBottomRoom(isBottomBarHidden);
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
        {toast}
        <RunMessage />
        <MusicMessage />
        <SoundMessage />
        <MusicBar />
        <RunBar isShown={!hidesRunBar} />
        <RunElsewhereBars />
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
  column: pageColumn,
  wideColumn: { maxWidth: 1000 },
  tools: { borderTopWidth: 1, borderColor: colors.border, backgroundColor: colors.background },
}));

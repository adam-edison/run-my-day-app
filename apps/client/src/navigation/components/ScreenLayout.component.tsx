import type { SaveStatus } from '@run-my-day/core/task-editor';
import { type ReactNode, useContext, useMemo, useState } from 'react';
import {
  KeyboardAvoidingView,
  type NativeScrollEvent,
  ScrollView,
  type ScrollViewProps,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useKeyboardVisibility } from '../../layout/hooks/use-keyboard-visibility.hook';
import { ScreenBackgroundGlow } from '../../layout/components/ScreenBackgroundGlow.component';
import { themedStyles } from '../../theme/themed-styles.hook';
import { radius, spacing } from '../../theme/theme.domain';
import type { ScreenHeaderActions } from '../../layout/layout.domain';
import { SaveStatusContext } from '../../layout/save-status.context';
import { ScreenSlotsContext } from '../../layout/screen-slots.context';
import { BottomBarSpaceContext } from '../bottom-bar-space.context';
import { RunPillDock } from '../../routine-run/components/RunPillDock.component';
import type { BottomBarSpace, CoveredParts, ScreenLayoutProps } from '../navigation.domain';
import { PageScrollContext } from '../page-scroll.context';
import { ScreenListContext } from '../screen-list.context';
import { ScreenHeader } from './ScreenHeader.component';

export function ScreenLayout({
  title,
  isWide = false,
  breadcrumbs,
  hasList = false,
  hidesRunPill,
  children,
}: ScreenLayoutProps) {
  const styles = useStyles();
  const { bottom } = useSafeAreaInsets();
  const { isKeyboardShown } = useKeyboardVisibility();
  const [footer, setFooter] = useState<ReactNode>(null);
  const [headerActions, setHeaderActions] = useState<ScreenHeaderActions | null>(null);
  const [count, setCount] = useState<number | null>(null);
  const [shownTitle, setTitle] = useState<string | null>(null);
  const [isTitleHidden, setTitleHidden] = useState(false);
  const [saveStatus, setSaveStatus] = useState<SaveStatus | null>(null);
  const [footerHeight, setFooterHeight] = useState(0);
  const [pillHeight, setPillHeight] = useState(0);
  const slots = useMemo(
    () => ({ setFooter, setHeaderActions, setCount, setTitle, setTitleHidden, setSaveStatus }),
    []
  );
  const reportScroll = useContext(PageScrollContext);
  const bottomBar = useContext(BottomBarSpaceContext);
  const hasFooter = footer !== null;
  const covered = { footerHeight: hasFooter ? footerHeight : 0, pillHeight, bottomBar };
  const { coveredHeight, pillBottom } = toCoveredSpace(covered, bottom);
  const bottomSpace = spacing.xxxl + coveredHeight;
  const scrollPadding: object = { scrollPaddingBottom: coveredHeight + spacing.md };

  const contentStyle = [styles.content, { paddingBottom: bottomSpace }];
  const columnStyle = [styles.column, isWide && styles.wideColumn];
  const header = (
    <ScreenHeader
      title={shownTitle ?? title}
      isTitleHidden={isTitleHidden}
      breadcrumbs={breadcrumbs}
      count={count}
      actions={headerActions}
    />
  );
  const scrollProps: ScrollViewProps = {
    style: scrollPadding,
    keyboardShouldPersistTaps: 'handled',
    scrollEventThrottle: 16,
    onScroll: event => reportScroll(...toScrollPosition(event.nativeEvent)),
  };

  return (
    <KeyboardAvoidingView behavior="padding" style={styles.screen}>
      <ScreenBackgroundGlow />
      {hasList ? (
        <ScreenListContext value={{ header, scrollProps, contentStyle, columnStyle }}>
          <ScreenSlotsContext value={slots}>{children}</ScreenSlotsContext>
        </ScreenListContext>
      ) : (
        <ScrollView {...scrollProps} contentContainerStyle={contentStyle}>
          <View style={columnStyle}>
            {header}
            <ScreenSlotsContext value={slots}>{children}</ScreenSlotsContext>
          </View>
        </ScrollView>
      )}
      {hasFooter && (
        <View
          style={styles.footer}
          onLayout={event => setFooterHeight(event.nativeEvent.layout.height)}
        >
          <View
            style={[
              styles.column,
              isWide && styles.wideColumn,
              styles.footerSheet,
              { paddingBottom: isKeyboardShown ? 0 : bottom },
            ]}
          >
            <SaveStatusContext value={saveStatus}>{footer}</SaveStatusContext>
          </View>
        </View>
      )}
      <RunPillDock
        isShown={hidesRunPill !== true}
        bottom={pillBottom}
        onHeightChange={setPillHeight}
      />
    </KeyboardAvoidingView>
  );
}

function toCoveredSpace({ footerHeight, pillHeight, bottomBar }: CoveredParts, inset: number) {
  const pillSpace = pillHeight === 0 ? 0 : pillHeight + spacing.sm;
  return {
    coveredHeight: footerHeight + bottomBar.height + pillSpace,
    pillBottom: toPillBottom(footerHeight, bottomBar, inset),
  };
}

function toPillBottom(footerHeight: number, bottomBar: BottomBarSpace, inset: number): number {
  if (footerHeight > 0) {
    return footerHeight + spacing.sm;
  }

  return bottomBar.isShown ? bottomBar.height + spacing.sm : spacing.md + inset;
}

function toScrollPosition({
  contentOffset,
  contentSize,
  layoutMeasurement,
}: NativeScrollEvent): [number, number] {
  return [contentOffset.y, contentSize.height - layoutMeasurement.height - contentOffset.y];
}

const useStyles = themedStyles(colors => ({
  screen: { flex: 1 },
  content: { alignItems: 'center', paddingHorizontal: spacing.lg, paddingTop: spacing.xxxl },
  column: { width: '100%', maxWidth: 560, alignSelf: 'center', gap: spacing.xxl },
  wideColumn: { maxWidth: 1000 },
  footer: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    alignItems: 'center',
    paddingHorizontal: spacing.lg,
  },
  footerSheet: {
    borderWidth: 1,
    borderBottomWidth: 0,
    borderColor: colors.border,
    borderTopLeftRadius: radius.row,
    borderTopRightRadius: radius.row,
    backgroundColor: colors.popover,
  },
}));

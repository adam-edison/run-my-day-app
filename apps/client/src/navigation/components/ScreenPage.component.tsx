import { View } from 'react-native';
import Animated, { useAnimatedRef } from 'react-native-reanimated';

import { pageColumn } from '../../layout/layout.domain';
import { PageScrollContext } from '../../layout/page-scroll.context';
import { RunMessage } from '../../routine-run/components/RunMessage.component';
import { themedStyles } from '../../theme/themed-styles.hook';
import { spacing } from '../../theme/theme.domain';
import type { ScreenPageProps } from '../navigation.domain';

export function ScreenPage({ hasList, isWide, isOnPageColor, toast, children }: ScreenPageProps) {
  const styles = useStyles();
  const scrollRef = useAnimatedRef<Animated.ScrollView>();
  const pageStyle = [styles.page, isOnPageColor && styles.pageColor];
  const columnStyle = [styles.column, isWide && styles.wideColumn];

  return (
    <View style={pageStyle}>
      <PageScrollContext value={scrollRef}>
        {hasList ? (
          <View style={[styles.page, columnStyle]}>{children}</View>
        ) : (
          <Animated.ScrollView
            ref={scrollRef}
            style={pageStyle}
            contentContainerStyle={[styles.content, isOnPageColor && styles.fullContent]}
            keyboardShouldPersistTaps="handled"
          >
            <View style={columnStyle}>{children}</View>
          </Animated.ScrollView>
        )}
      </PageScrollContext>
      {toast?.edge === 'top' && (
        <View pointerEvents="box-none" style={[styles.toast, styles.topToast]}>
          {toast.contents}
        </View>
      )}
      <View pointerEvents="box-none" style={[styles.toast, styles.bottomToast]}>
        <RunMessage />
        {toast?.edge === 'bottom' && toast.contents}
      </View>
    </View>
  );
}

const useStyles = themedStyles(colors => ({
  page: { flex: 1, minHeight: 0, backgroundColor: colors.card },
  pageColor: { backgroundColor: colors.background },
  content: { flexGrow: 1, paddingBottom: 24 },
  fullContent: { paddingBottom: 0 },
  column: pageColumn,
  wideColumn: { maxWidth: 1000 },
  toast: { position: 'absolute', left: spacing.md, right: spacing.md, zIndex: 1 },
  topToast: { top: spacing.sm },
  bottomToast: { bottom: spacing.md },
}));

import { View } from 'react-native';
import Animated, { useAnimatedRef } from 'react-native-reanimated';

import { pageColumn } from '../../layout/layout.domain';
import { PageScrollContext } from '../../layout/page-scroll.context';
import { themedStyles } from '../../theme/themed-styles.hook';
import type { ScreenPageProps } from '../navigation.domain';

export function ScreenPage({ hasList, isWide, isOnPageColor, children }: ScreenPageProps) {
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
}));

import { View } from 'react-native';
import Animated, { useAnimatedRef } from 'react-native-reanimated';

import { PageScrollProvider } from '../../layout/components/PageScrollProvider.component';
import { pageColumn } from '../../layout/layout.domain';
import { themedStyles } from '../../theme/themed-styles.hook';
import type { ScreenPageProps } from '../navigation.domain';

export function ScreenPage({ hasList, isWide, isOnPageColor, children }: ScreenPageProps) {
  const styles = useStyles();
  const scrollRef = useAnimatedRef<Animated.ScrollView>();
  const pageStyle = [styles.page, isOnPageColor && styles.pageColor];
  const columnStyle = [styles.column, isWide && styles.wideColumn];

  return (
    <View style={pageStyle}>
      <PageScrollProvider scrollRef={scrollRef}>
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
      </PageScrollProvider>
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

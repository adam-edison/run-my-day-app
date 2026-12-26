import { View } from 'react-native';
import Animated, { useAnimatedRef } from 'react-native-reanimated';

import { PageScrollContext } from '../../layout/page-scroll.context';
import { themedStyles } from '../../theme/themed-styles.hook';
import { spacing } from '../../theme/theme.domain';
import type { PageBodyProps } from '../navigation.domain';

export function PageBody({ hasList, columnStyle, toast, children }: PageBodyProps) {
  const styles = useStyles();
  const scrollRef = useAnimatedRef<Animated.ScrollView>();

  return (
    <View style={styles.page}>
      <PageScrollContext value={scrollRef}>
        {hasList ? (
          <View style={[styles.page, columnStyle]}>{children}</View>
        ) : (
          <Animated.ScrollView
            ref={scrollRef}
            style={styles.page}
            contentContainerStyle={styles.content}
            keyboardShouldPersistTaps="handled"
          >
            <View style={columnStyle}>{children}</View>
          </Animated.ScrollView>
        )}
      </PageScrollContext>
      {toast !== null && (
        <View
          pointerEvents="box-none"
          style={[styles.toast, toast.edge === 'top' ? styles.topToast : styles.bottomToast]}
        >
          {toast.contents}
        </View>
      )}
    </View>
  );
}

const useStyles = themedStyles(colors => ({
  page: { flex: 1, minHeight: 0, backgroundColor: colors.card },
  content: { flexGrow: 1, paddingBottom: 24 },
  toast: { position: 'absolute', left: spacing.md, right: spacing.md, zIndex: 1 },
  topToast: { top: spacing.sm },
  bottomToast: { bottom: spacing.md },
}));

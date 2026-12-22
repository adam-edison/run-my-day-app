import { Animated } from 'react-native';

import { ThemedText } from '../../theme/components/ThemedText.component';
import { useSlideIn } from '../../theme/hooks/use-slide-in.hook';
import { themedStyles } from '../../theme/themed-styles.hook';
import { fontFamily, slideInDistance } from '../../theme/theme.domain';
import { detailRowLineHeight, type DetailRowValueProps } from '../detail-row.domain';

export function DetailRowValue({
  value,
  badge,
  trailingSpace,
  isEmpty = false,
  isCrossedOut = false,
  isSlidingIn = false,
}: DetailRowValueProps) {
  const styles = useStyles();
  const slide = useSlideIn(isSlidingIn);
  const translateX = slide.interpolate({ inputRange: [0, 1], outputRange: [slideInDistance, 0] });
  const slideStyle = { opacity: slide, transform: [{ translateX }] };
  const textStyle = [
    styles.text,
    isEmpty && styles.emptyText,
    isCrossedOut && styles.crossedOutText,
  ];

  return (
    <Animated.View
      style={[styles.value, { marginRight: trailingSpace }, isSlidingIn && slideStyle]}
    >
      {badge ?? <ThemedText style={textStyle}>{value}</ThemedText>}
    </Animated.View>
  );
}

const useStyles = themedStyles(colors => ({
  value: { flex: 1, minWidth: 0, alignItems: 'flex-start' },
  text: { fontFamily: fontFamily.medium, lineHeight: detailRowLineHeight },
  emptyText: { color: colors.mutedForeground, fontFamily: fontFamily.regular },
  crossedOutText: { textDecorationLine: 'line-through' },
}));

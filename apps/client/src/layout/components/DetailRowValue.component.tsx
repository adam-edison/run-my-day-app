import { Animated } from 'react-native';

import { ThemedText } from '../../theme/components/ThemedText.component';
import { useSlideIn } from '../../theme/hooks/use-slide-in.hook';
import { themedStyles } from '../../theme/themed-styles.hook';
import { fontSize, slideInDistance } from '../../theme/theme.domain';
import { detailRowLineHeight, type DetailRowValueProps } from '../detail-row.domain';

export function DetailRowValue({ badge, note, isSlidingIn = false, ...text }: DetailRowValueProps) {
  const styles = useStyles();
  const slide = useSlideIn(isSlidingIn);
  const translateX = slide.interpolate({ inputRange: [0, 1], outputRange: [slideInDistance, 0] });
  const slideStyle = { opacity: slide, transform: [{ translateX }] };

  return (
    <Animated.View style={[styles.value, isSlidingIn && slideStyle]}>
      {badge ?? <DetailRowText {...text} />}
      {note !== undefined && (
        <ThemedText style={[styles.text, styles.note, styles.mutedText]}>{note}</ThemedText>
      )}
    </Animated.View>
  );
}

function DetailRowText({ value, isOneLine, isEmpty, isCrossedOut }: DetailRowValueProps) {
  const styles = useStyles();

  return (
    <ThemedText
      numberOfLines={isOneLine ? 1 : undefined}
      style={[
        styles.text,
        isOneLine && styles.fullText,
        isEmpty && styles.mutedText,
        isCrossedOut && styles.crossedOutText,
      ]}
    >
      {value}
    </ThemedText>
  );
}

const useStyles = themedStyles(colors => ({
  value: { flex: 1, minWidth: 0, flexDirection: 'row', alignItems: 'flex-start', gap: 5 },
  text: { flexShrink: 1, fontSize: fontSize.button, lineHeight: detailRowLineHeight },
  fullText: { flexGrow: 1 },
  note: { flexShrink: 0 },
  mutedText: { color: colors.mutedForeground },
  crossedOutText: { textDecorationLine: 'line-through' },
}));

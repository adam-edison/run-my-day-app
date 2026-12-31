import { View } from 'react-native';

import { ThemedText } from '../../theme/components/ThemedText.component';
import { useThemeColors } from '../../theme/hooks/use-theme-colors.hook';
import { themedStyles } from '../../theme/themed-styles.hook';
import { fontSize, iconStrokeWidth, radius } from '../../theme/theme.domain';
import type { ProgressRowProps } from '../setting-row.domain';
import { OptionLine } from './OptionLine.component';

export function ProgressRow({
  icon: Icon,
  label,
  progressLabel,
  value,
  total,
  text,
}: ProgressRowProps) {
  const styles = useStyles();
  const { mutedForeground } = useThemeColors();
  const share = total === 0 ? 0 : value / total;

  return (
    <OptionLine>
      {Icon !== undefined && (
        <Icon size={16} color={mutedForeground} strokeWidth={iconStrokeWidth} aria-hidden />
      )}
      {label !== undefined && <ThemedText style={styles.label}>{label}</ThemedText>}
      <View
        role="progressbar"
        aria-label={progressLabel}
        aria-valuemin={0}
        aria-valuemax={total}
        aria-valuenow={value}
        style={styles.track}
      >
        <View style={[styles.fill, { width: `${share * 100}%` }]} />
      </View>
      <ThemedText variant="muted" style={styles.text}>
        {text}
      </ThemedText>
    </OptionLine>
  );
}

const useStyles = themedStyles(colors => ({
  label: { fontSize: fontSize.button },
  track: {
    flex: 1,
    minWidth: 48,
    height: 6,
    borderRadius: radius.base,
    backgroundColor: colors.border,
    overflow: 'hidden',
  },
  fill: { height: '100%', borderRadius: radius.base, backgroundColor: colors.primary },
  text: { fontSize: fontSize.caption, fontVariant: ['tabular-nums'] },
}));

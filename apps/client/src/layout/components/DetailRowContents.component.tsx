import ChevronDown from 'lucide-react-native/icons/chevron-down';
import ChevronRight from 'lucide-react-native/icons/chevron-right';
import { View } from 'react-native';

import { ThemedText } from '../../theme/components/ThemedText.component';
import { useThemeColors } from '../../theme/hooks/use-theme-colors.hook';
import { themedStyles } from '../../theme/themed-styles.hook';
import { iconStrokeWidth, spacing } from '../../theme/theme.domain';
import {
  type DetailRowContentsProps,
  detailRowLineHeight,
  detailRowPadding,
} from '../detail-row.domain';
import { DetailRowValue } from './DetailRowValue.component';

const arrows = { menu: ChevronDown, dialog: ChevronRight };

export function DetailRowContents({
  label,
  icon,
  arrow,
  canPress = false,
  ...valueProps
}: DetailRowContentsProps) {
  const styles = useStyles();
  const colors = useThemeColors();
  const Arrow = arrow === undefined ? null : arrows[arrow];
  return (
    <View style={styles.row}>
      <View style={styles.icon}>{icon}</View>
      <ThemedText variant="muted" style={styles.label}>
        {label}
      </ThemedText>
      <DetailRowValue {...valueProps} />
      {Arrow !== null && (
        <View style={[styles.icon, !canPress && styles.hiddenArrow]}>
          <Arrow
            size={16}
            color={colors.mutedForeground}
            strokeWidth={iconStrokeWidth}
            aria-hidden
          />
        </View>
      )}
    </View>
  );
}

const useStyles = themedStyles(() => ({
  row: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.sm,
    padding: detailRowPadding,
  },
  icon: {
    width: 16,
    height: detailRowLineHeight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  label: { width: 74, lineHeight: detailRowLineHeight },
  hiddenArrow: { opacity: 0 },
}));

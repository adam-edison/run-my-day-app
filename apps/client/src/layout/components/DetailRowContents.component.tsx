import ChevronDown from 'lucide-react-native/icons/chevron-down';
import ChevronRight from 'lucide-react-native/icons/chevron-right';
import { View } from 'react-native';

import { ThemedText } from '../../theme/components/ThemedText.component';
import { useThemeColors } from '../../theme/hooks/use-theme-colors.hook';
import { themedStyles } from '../../theme/themed-styles.hook';
import { iconStrokeWidth } from '../../theme/theme.domain';
import {
  type DetailRowContentsProps,
  detailRowLineHeight,
  detailRowPadding,
  detailRowTrailingWidth,
} from '../detail-row.domain';
import { cardPadding } from '../layout.domain';
import { DetailRowValue } from './DetailRowValue.component';

const arrows = { menu: ChevronDown, dialog: ChevronRight, page: ChevronRight };

export function DetailRowContents({
  label,
  isLabelWide = false,
  icon,
  arrow,
  canPress = false,
  hasTrailing,
  ...valueProps
}: DetailRowContentsProps) {
  const styles = useStyles();
  const colors = useThemeColors();
  const Arrow = arrow === undefined || !canPress || hasTrailing ? null : arrows[arrow];

  return (
    <View style={[styles.row, hasTrailing && styles.trailingRoom]}>
      <View style={styles.icon}>{icon}</View>
      <ThemedText variant="muted" style={[styles.label, !isLabelWide && styles.narrow]}>
        {label}
      </ThemedText>
      <DetailRowValue {...valueProps} />
      {Arrow !== null && (
        <View style={styles.icon}>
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
    gap: 9,
    paddingVertical: detailRowPadding,
    paddingLeft: cardPadding,
    paddingRight: 12,
  },
  trailingRoom: { paddingRight: detailRowTrailingWidth },
  icon: {
    width: 16,
    height: detailRowLineHeight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  label: { fontSize: 14, lineHeight: detailRowLineHeight },
  narrow: { width: 70 },
}));

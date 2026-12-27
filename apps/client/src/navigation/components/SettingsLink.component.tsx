import { Link } from 'expo-router';
import ChevronRight from 'lucide-react-native/icons/chevron-right';
import TriangleAlert from 'lucide-react-native/icons/triangle-alert';
import { Pressable, View } from 'react-native';

import { RowListItem } from '../../layout/components/RowListItem.component';
import { cardPadding } from '../../layout/layout.domain';
import { ThemedText } from '../../theme/components/ThemedText.component';
import { useThemeColors } from '../../theme/hooks/use-theme-colors.hook';
import { themedStyles } from '../../theme/themed-styles.hook';
import { fontFamily, iconStrokeWidth, rowMinHeight } from '../../theme/theme.domain';
import type { SettingsLinkProps } from '../navigation.domain';

export function SettingsLink({
  index,
  href,
  icon: Icon,
  name,
  value,
  hasProblem = false,
}: SettingsLinkProps) {
  const styles = useStyles();
  const { destructive, mutedForeground } = useThemeColors();

  return (
    <RowListItem index={index} style={styles.item}>
      <Link href={href} asChild>
        <Pressable>
          <View style={styles.row}>
            <Icon size={18} color={mutedForeground} strokeWidth={iconStrokeWidth} aria-hidden />
            <ThemedText style={styles.name}>{name}</ThemedText>
            {hasProblem && (
              <TriangleAlert
                testID="settings-problem"
                size={16}
                color={destructive}
                strokeWidth={iconStrokeWidth}
                aria-hidden
              />
            )}
            <ThemedText variant="muted" style={styles.value}>
              {value}
            </ThemedText>
            <ChevronRight
              size={16}
              color={mutedForeground}
              strokeWidth={iconStrokeWidth}
              aria-hidden
            />
          </View>
        </Pressable>
      </Link>
    </RowListItem>
  );
}

const useStyles = themedStyles(() => ({
  item: { paddingHorizontal: 0 },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    minHeight: rowMinHeight,
    paddingHorizontal: cardPadding,
  },
  name: { flex: 1, minWidth: 0, fontFamily: fontFamily.semibold },
  value: { fontSize: 13.5 },
}));

import { Link } from 'expo-router';
import ChevronRight from 'lucide-react-native/icons/chevron-right';
import { Pressable, View } from 'react-native';

import { cardPadding } from '../../layout/layout.domain';
import { ThemedText } from '../../theme/components/ThemedText.component';
import { useThemeColors } from '../../theme/hooks/use-theme-colors.hook';
import { themedStyles } from '../../theme/themed-styles.hook';
import { fontFamily, fontSize, iconStrokeWidth, rowMinHeight } from '../../theme/theme.domain';
import type { SettingsLinkProps } from '../navigation.domain';

export function SettingsLink({ href, icon: Icon, name, value }: SettingsLinkProps) {
  const styles = useStyles();
  const { mutedForeground } = useThemeColors();
  const iconProps = { size: 16, color: mutedForeground, strokeWidth: iconStrokeWidth };

  return (
    <Link href={href} asChild>
      <Pressable>
        <View style={styles.row}>
          <Icon {...iconProps} aria-hidden />
          <ThemedText style={styles.name}>{name}</ThemedText>
          {value !== undefined && (
            <ThemedText variant="muted" style={styles.value}>
              {value}
            </ThemedText>
          )}
          <ChevronRight {...iconProps} aria-hidden />
        </View>
      </Pressable>
    </Link>
  );
}

const useStyles = themedStyles(colors => ({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    minHeight: rowMinHeight,
    paddingHorizontal: cardPadding,
    borderBottomWidth: 1,
    borderColor: colors.border,
  },
  name: { flex: 1, minWidth: 0, fontFamily: fontFamily.semibold },
  value: { fontSize: fontSize.label },
}));

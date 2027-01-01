import Sunrise from 'lucide-react-native/icons/sunrise';
import { View } from 'react-native';

import { ThemedText } from '../../theme/components/ThemedText.component';
import { useThemeColors } from '../../theme/hooks/use-theme-colors.hook';
import { themedStyles } from '../../theme/themed-styles.hook';
import { fontFamily, iconStrokeWidth, radius, spacing } from '../../theme/theme.domain';
import { type AreaLinksProps, navigationAreas } from '../navigation.domain';
import { AreaLink } from './AreaLink.component';

export function Sidebar({ shownArea, onPressArea }: AreaLinksProps) {
  const styles = useStyles();
  const colors = useThemeColors();

  return (
    <View style={styles.sidebar}>
      <View style={styles.brand}>
        <Sunrise size={24} color={colors.foreground} strokeWidth={iconStrokeWidth} aria-hidden />
        <ThemedText style={styles.brandText}>Run My Day</ThemedText>
      </View>
      <View role="tablist" aria-label="Areas" style={styles.links}>
        {navigationAreas.map(area => (
          <AreaLink
            key={area.name}
            area={area}
            isCurrent={area.name === shownArea}
            layout="inline"
            onPress={() => onPressArea(area.name)}
          />
        ))}
      </View>
    </View>
  );
}

const useStyles = themedStyles(colors => ({
  sidebar: {
    alignSelf: 'flex-start',
    width: 210,
    gap: spacing.xs,
    margin: spacing.xl,
    padding: spacing.md,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.base,
    backgroundColor: colors.card,
  },
  links: { gap: spacing.xs },
  brand: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingHorizontal: spacing.md,
    paddingTop: spacing.sm,
    paddingBottom: spacing.lg,
  },
  brandText: { fontFamily: fontFamily.semibold, fontSize: 18 },
}));

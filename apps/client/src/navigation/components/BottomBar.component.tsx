import { View } from 'react-native';

import { themedStyles } from '../../theme/themed-styles.hook';
import { radius, spacing } from '../../theme/theme.domain';
import { type AreaLinksProps, navigationAreas } from '../navigation.domain';
import { AreaLink } from './AreaLink.component';

export function BottomBar({ currentArea }: AreaLinksProps) {
  const styles = useStyles();

  return (
    <View role="navigation" aria-label="Areas" style={styles.bar}>
      {navigationAreas.map(area => (
        <AreaLink key={area.name} area={area} isCurrent={area === currentArea} layout="stacked" />
      ))}
    </View>
  );
}

const useStyles = themedStyles(colors => ({
  bar: {
    flexDirection: 'row',
    gap: spacing.xs,
    marginHorizontal: spacing.md,
    marginBottom: spacing.md,
    padding: spacing.xs,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.pill,
    backgroundColor: colors.card,
    boxShadow: colors.cardShadow,
  },
}));

import { Pressable, StyleSheet, Text } from 'react-native';

import { useThemeColors } from '../../theme/hooks/use-theme-colors.hook';
import { themedStyles } from '../../theme/themed-styles.hook';
import { fontFamily, iconStrokeWidth, radius, spacing } from '../../theme/theme.domain';
import type { AreaLinkProps } from '../navigation.domain';

export function AreaLink({ area, isCurrent, layout, onPress }: AreaLinkProps) {
  const styles = useStyles();
  const colors = useThemeColors();
  const { icon: Icon, name } = area;
  const isStacked = layout === 'stacked';
  const color = isCurrent ? colors.foreground : colors.mutedForeground;

  return (
    <Pressable
      role="tab"
      aria-label={name}
      aria-selected={isCurrent}
      onPress={onPress}
      style={StyleSheet.flatten([
        isStacked ? styles.stackedLink : styles.inlineLink,
        !isStacked && isCurrent && styles.currentLink,
      ])}
    >
      <Icon size={isStacked ? 20 : 22} color={color} strokeWidth={iconStrokeWidth} aria-hidden />
      <Text
        style={[
          isStacked ? styles.stackedLabel : styles.inlineLabel,
          { color },
          isCurrent && styles.currentLabel,
        ]}
      >
        {name}
      </Text>
    </Pressable>
  );
}

const useStyles = themedStyles(colors => ({
  inlineLink: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.lg,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    borderRadius: radius.base,
  },
  stackedLink: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 3,
    height: 48,
    marginHorizontal: 2,
    borderRadius: radius.base,
  },
  currentLink: { backgroundColor: colors.stripe },
  inlineLabel: { fontFamily: fontFamily.medium, fontSize: 17 },
  stackedLabel: { fontFamily: fontFamily.medium, fontSize: 12, lineHeight: 14 },
  currentLabel: { fontFamily: fontFamily.bold },
}));

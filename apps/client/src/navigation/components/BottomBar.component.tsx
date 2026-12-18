import Plus from 'lucide-react-native/icons/plus';
import { useContext } from 'react';
import { Pressable, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useThemeColors } from '../../theme/hooks/use-theme-colors.hook';
import { themedStyles } from '../../theme/themed-styles.hook';
import { radius, spacing } from '../../theme/theme.domain';
import { CaptureContext } from '../capture.context';
import { type BottomBarProps, type NavigationArea, navigationAreas } from '../navigation.domain';
import { AreaLink } from './AreaLink.component';

const middle = Math.ceil(navigationAreas.length / 2);
const firstAreas = navigationAreas.slice(0, middle);
const lastAreas = navigationAreas.slice(middle);

export function BottomBar({ currentArea, onHeightChange }: BottomBarProps) {
  const styles = useStyles();
  const colors = useThemeColors();
  const { bottom } = useSafeAreaInsets();
  const openCapture = useContext(CaptureContext);

  return (
    <View
      style={styles.floating}
      onLayout={event => onHeightChange(event.nativeEvent.layout.height)}
    >
      <View
        role="tablist"
        aria-label="Areas"
        style={[styles.bar, { marginBottom: spacing.md + bottom }]}
      >
        {firstAreas.map(area => toAreaLink(area, currentArea))}
        <Pressable
          role="button"
          aria-label="Quick capture a task"
          style={styles.capture}
          onPress={openCapture}
        >
          <Plus size={24} color={colors.primaryForeground} strokeWidth={2.25} aria-hidden />
        </Pressable>
        {lastAreas.map(area => toAreaLink(area, currentArea))}
      </View>
    </View>
  );
}

function toAreaLink(area: NavigationArea, currentArea: NavigationArea | null) {
  return <AreaLink key={area.name} area={area} isCurrent={area === currentArea} layout="stacked" />;
}

const useStyles = themedStyles(colors => ({
  floating: { position: 'absolute', left: 0, right: 0, bottom: 0, pointerEvents: 'box-none' },
  bar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    marginHorizontal: spacing.md,
    padding: spacing.xs,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.pill,
    backgroundColor: colors.card,
    boxShadow: colors.cardShadow,
  },
  capture: {
    alignItems: 'center',
    justifyContent: 'center',
    width: 56,
    height: 56,
    marginHorizontal: 2,
    borderRadius: radius.pill,
    backgroundColor: colors.primary,
    boxShadow: colors.cardShadow,
  },
}));

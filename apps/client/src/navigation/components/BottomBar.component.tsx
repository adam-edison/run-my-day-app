import Plus from 'lucide-react-native/icons/plus';
import { useContext } from 'react';
import { Pressable, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useThemeColors } from '../../theme/hooks/use-theme-colors.hook';
import { themedStyles } from '../../theme/themed-styles.hook';
import { radius } from '../../theme/theme.domain';
import { CaptureContext } from '../capture.context';
import { type AreaLinksProps, type NavigationArea, navigationAreas } from '../navigation.domain';
import { AreaLink } from './AreaLink.component';

const firstAreas = navigationAreas.slice(0, 2);
const lastAreas = navigationAreas.slice(2);

export function BottomBar(links: AreaLinksProps) {
  const styles = useStyles();
  const colors = useThemeColors();
  const { bottom } = useSafeAreaInsets();
  const openCapture = useContext(CaptureContext);

  return (
    <View role="tablist" aria-label="Areas" style={[styles.bar, { paddingBottom: bottom }]}>
      {firstAreas.map(area => toAreaLink(area, links))}
      <Pressable
        role="button"
        aria-label="Add"
        style={styles.capture}
        onPress={() => openCapture(null)}
      >
        <Plus size={23} color={colors.primaryForeground} strokeWidth={2.25} aria-hidden />
      </Pressable>
      {lastAreas.map(area => toAreaLink(area, links))}
    </View>
  );
}

function toAreaLink(area: NavigationArea, { shownArea, onPressArea }: AreaLinksProps) {
  return (
    <AreaLink
      key={area.name}
      area={area}
      isCurrent={area.name === shownArea}
      layout="stacked"
      onPress={() => onPressArea(area.name)}
    />
  );
}

const useStyles = themedStyles(colors => ({
  bar: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: 56,
    paddingHorizontal: 5,
    borderTopWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.background,
  },
  capture: {
    alignItems: 'center',
    justifyContent: 'center',
    width: 46,
    height: 46,
    marginHorizontal: 7,
    borderRadius: radius.base,
    backgroundColor: colors.primary,
  },
}));

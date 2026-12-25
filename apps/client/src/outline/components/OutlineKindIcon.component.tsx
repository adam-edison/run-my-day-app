import ClipboardList from 'lucide-react-native/icons/clipboard-list';
import Layers from 'lucide-react-native/icons/layers';
import RefreshCw from 'lucide-react-native/icons/refresh-cw';
import Timer from 'lucide-react-native/icons/timer';
import { StyleSheet, View } from 'react-native';

import { useThemeColors } from '../../theme/hooks/use-theme-colors.hook';
import { iconStrokeWidth } from '../../theme/theme.domain';
import type { OutlineKindIconProps } from '../outline.domain';

const kindIcons = { routine: RefreshCw, task: ClipboardList, group: Layers, step: Timer };

export function OutlineKindIcon({ kind, isHere }: OutlineKindIconProps) {
  const colors = useThemeColors();
  const KindIcon = kindIcons[kind];

  return (
    <View aria-hidden style={styles.slot}>
      <KindIcon
        size={16}
        color={isHere ? colors.focus : colors.mutedForeground}
        strokeWidth={iconStrokeWidth}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  slot: { width: 32, height: 32, alignItems: 'center', justifyContent: 'center' },
});

import { historyRangeChoices } from '@run-my-day/core/history-screen';
import ChevronDown from 'lucide-react-native/icons/chevron-down';
import { Pressable, View } from 'react-native';

import { Menu } from '../../layout/components/Menu.component';
import { MenuItem } from '../../layout/components/MenuItem.component';
import { useMenuAnchor } from '../../layout/hooks/use-menu-anchor.hook';
import { ThemedText } from '../../theme/components/ThemedText.component';
import { useThemeColors } from '../../theme/hooks/use-theme-colors.hook';
import { themedStyles } from '../../theme/themed-styles.hook';
import { fontFamily, iconStrokeWidth } from '../../theme/theme.domain';
import type { HistoryRangeTitleProps } from '../history.domain';

export function HistoryRangeTitle({ range, onChoose }: HistoryRangeTitleProps) {
  const styles = useStyles();
  const colors = useThemeColors();
  const menu = useMenuAnchor();
  const rangeLabel = historyRangeChoices.find(choice => choice.value === range)?.label ?? '';

  return (
    <View style={styles.title}>
      <Pressable
        role="button"
        aria-label={`Date range, ${rangeLabel}`}
        aria-haspopup="menu"
        aria-expanded={menu.isOpen}
        style={styles.button}
        onPress={menu.open}
      >
        <ThemedText numberOfLines={1} style={styles.range}>
          {rangeLabel}
        </ThemedText>
        <ChevronDown
          size={16}
          color={colors.mutedForeground}
          strokeWidth={iconStrokeWidth}
          aria-hidden
        />
      </Pressable>
      <Menu
        label="Date range"
        isOpen={menu.isOpen}
        anchor={menu.anchor}
        footer={null}
        onClose={menu.close}
      >
        {historyRangeChoices.map(choice => (
          <MenuItem
            key={choice.value}
            label={choice.label}
            isChosen={choice.value === range}
            onPress={() => {
              menu.close();
              onChoose(choice.value);
            }}
          />
        ))}
      </Menu>
    </View>
  );
}

const useStyles = themedStyles(() => ({
  title: { flex: 1, minWidth: 0, alignItems: 'flex-start' },
  button: { flexDirection: 'row', alignItems: 'center', gap: 6, maxWidth: '100%', height: 44 },
  range: { flexShrink: 1, fontFamily: fontFamily.semibold, fontSize: 15.5 },
}));

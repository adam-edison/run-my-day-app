import ChevronDown from 'lucide-react-native/icons/chevron-down';
import ListMusic from 'lucide-react-native/icons/list-music';
import { Pressable, StyleSheet } from 'react-native';

import { ChoiceMenu } from '../../form/components/ChoiceMenu.component';
import { useMenuAnchor } from '../../layout/hooks/use-menu-anchor.hook';
import { ThemedText } from '../../theme/components/ThemedText.component';
import { useThemeColors } from '../../theme/hooks/use-theme-colors.hook';
import { fontSize, iconStrokeWidth } from '../../theme/theme.domain';
import { useTracksPerPageChoice } from '../hooks/use-tracks-per-page-choice.hook';
import { MusicSettingRow } from './MusicSettingRow.component';

export function TracksPerPageRow() {
  const { mutedForeground } = useThemeColors();
  const menu = useMenuAnchor();
  const { label, choices, value, onChoose } = useTracksPerPageChoice();

  return (
    <>
      <Pressable
        role="button"
        aria-label={`${label}, ${value}`}
        aria-haspopup="menu"
        aria-expanded={menu.isOpen}
        onPress={menu.open}
      >
        <MusicSettingRow icon={ListMusic} label={label}>
          <ThemedText variant="muted" style={styles.count}>
            {value}
          </ThemedText>
          <ChevronDown
            size={16}
            color={mutedForeground}
            strokeWidth={iconStrokeWidth}
            aria-hidden
          />
        </MusicSettingRow>
      </Pressable>
      <ChoiceMenu
        label={label}
        menu={menu}
        choices={choices}
        selectedValue={value}
        onChoose={onChoose}
      />
    </>
  );
}

const styles = StyleSheet.create({
  count: { fontSize: fontSize.label, fontVariant: ['tabular-nums'] },
});

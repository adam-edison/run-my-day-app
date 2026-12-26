import {
  type MediaButtonName,
  type TimedActionType,
  toMediaActionText,
} from '@run-my-day/core/media-buttons';
import ChevronDown from 'lucide-react-native/icons/chevron-down';
import { useState } from 'react';
import { Pressable, View } from 'react-native';

import { SettingRow } from '../../layout/components/SettingRow.component';
import { useMenuAnchor } from '../../layout/hooks/use-menu-anchor.hook';
import { RunLengthDialog } from '../../routine-run/components/RunLengthDialog.component';
import { ThemedText } from '../../theme/components/ThemedText.component';
import { useThemeColors } from '../../theme/hooks/use-theme-colors.hook';
import { iconStrokeWidth } from '../../theme/theme.domain';
import type { MediaButtonFieldProps } from '../media-buttons.domain';
import { MediaActionMenu } from './MediaActionMenu.component';

const buttonLabels: Record<MediaButtonName, string> = {
  playPause: 'Play/pause',
  nextTrack: 'Next track',
  previousTrack: 'Previous track',
  fastForward: 'Fast forward',
  rewind: 'Rewind',
};

const lengthTitles: Record<TimedActionType, string> = {
  pauseForSetTime: 'Pause for a set time',
  addTime: 'Add time',
};

export function MediaButtonField({ button, action, isDisabled, onChoose }: MediaButtonFieldProps) {
  const { mutedForeground } = useThemeColors();
  const menu = useMenuAnchor();
  const [lengthType, setLengthType] = useState<TimedActionType>('addTime');
  const [isLengthOpen, setIsLengthOpen] = useState(false);
  const label = buttonLabels[button];
  const actionText = toMediaActionText(action);

  return (
    <View role="listitem">
      <Pressable
        role="button"
        aria-label={`${label}, ${actionText}`}
        aria-haspopup="menu"
        aria-expanded={menu.isOpen}
        disabled={isDisabled}
        onPress={menu.open}
      >
        <SettingRow label={label}>
          <ThemedText variant="muted">{actionText}</ThemedText>
          <ChevronDown
            size={16}
            color={mutedForeground}
            strokeWidth={iconStrokeWidth}
            aria-hidden
          />
        </SettingRow>
      </Pressable>
      <MediaActionMenu
        label={label}
        chosen={action.type}
        menu={menu}
        onChoose={type => {
          if (type === 'addTime' || type === 'pauseForSetTime') {
            setLengthType(type);
            setIsLengthOpen(true);
          } else {
            onChoose({ button, action: { type } });
          }
        }}
      />
      <RunLengthDialog
        title={lengthTitles[lengthType]}
        chooseLabel="Choose"
        isOpen={isLengthOpen}
        onChoose={lengthSeconds => {
          setIsLengthOpen(false);
          onChoose({ button, action: { type: lengthType, lengthSeconds } });
        }}
        onClose={() => setIsLengthOpen(false)}
      />
    </View>
  );
}

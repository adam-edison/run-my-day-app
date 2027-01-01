import { LARGEST_LOWERED_PERCENT, toChosenAnnouncementMusic } from '@run-my-day/core/run-music';

import { ChoiceMenu } from '../../form/components/ChoiceMenu.component';
import { NumberDialog } from '../../form/components/NumberDialog.component';
import { SettingSwitch } from '../../form/components/SettingSwitch.component';
import { useWholeNumberDialog } from '../../form/hooks/use-whole-number-dialog.hook';
import { SettingValueRow } from '../../layout/components/SettingValueRow.component';
import { useMenuAnchor } from '../../layout/hooks/use-menu-anchor.hook';
import { PageListHeader } from '../../navigation/components/PageListHeader.component';
import type { RoutineMusicSoundProps } from '../routine.domain';

const lowerChoice = { value: 'lower', label: 'Lower the music' };
const pauseChoice = { value: 'pause', label: 'Pause the music' };

export function RoutineMusicSound({ settings, canEdit, onChange }: RoutineMusicSoundProps) {
  const chosen = toChosenAnnouncementMusic(settings);
  const { announcementMusic, loweredMusicPercent, rewindsMusic } = chosen;
  const menu = useMenuAnchor();
  const { open, dialogProps } = useWholeNumberDialog({
    value: loweredMusicPercent,
    largestValue: LARGEST_LOWERED_PERCENT,
    onSave: percent => onChange({ loweredMusicPercent: percent }),
  });
  const isPausing = announcementMusic === 'pause';
  const choice = isPausing ? pauseChoice : lowerChoice;

  return (
    <>
      <PageListHeader label="Sound" />
      <SettingValueRow
        label="During announcements"
        value={choice.label}
        canEdit={canEdit}
        popup="menu"
        onPress={menu.open}
      />
      <ChoiceMenu
        label="During announcements"
        menu={menu}
        choices={[lowerChoice, pauseChoice]}
        selectedValue={announcementMusic}
        onChoose={value => onChange({ announcementMusic: value === 'pause' ? 'pause' : 'lower' })}
      />
      {!isPausing && (
        <SettingValueRow
          label="Lower it to"
          value={`${loweredMusicPercent} %`}
          canEdit={canEdit}
          onPress={open}
        />
      )}
      <NumberDialog {...dialogProps} title="Lower it to" fieldLabel="Lower it to" unit="%" />
      <SettingSwitch
        label="Rewind after announcements"
        isOn={rewindsMusic}
        isDisabled={!canEdit}
        onChange={isOn => onChange({ rewindsMusic: isOn })}
      />
    </>
  );
}

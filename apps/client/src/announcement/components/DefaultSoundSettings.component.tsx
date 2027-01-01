import { defaultSounds } from '@run-my-day/core/announcement';
import Folder from 'lucide-react-native/icons/folder';
import { View } from 'react-native';

import { useAppClients } from '../../app.context';
import { Button } from '../../form/components/Button.component';
import { SectionHeader } from '../../layout/components/SectionHeader.component';
import { cardPadding } from '../../layout/layout.domain';
import { themedStyles } from '../../theme/themed-styles.hook';
import { toAppSound, toDeviceSound } from '../default-sound.helpers';
import { useAnnouncementVolumes } from '../hooks/use-announcement-volumes.hook';
import { useDefaultSound } from '../hooks/use-default-sound.hook';
import { usePickedSound } from '../hooks/use-picked-sound.hook';
import { SoundRow } from './SoundRow.component';
import { VolumeRow } from './VolumeRow.component';

export function DefaultSoundSettings() {
  const styles = useStyles();
  const { defaultSoundApi, announcementVolumeApi, announcementPlayer } = useAppClients();
  const choice = useDefaultSound();
  const volumes = useAnnouncementVolumes();
  const chooseFile = usePickedSound();

  if (choice === null || volumes === null) {
    return null;
  }

  const { sound, ownSound } = choice;
  const isOwnPicked = ownSound?.isUsed === true;

  return (
    <>
      <SectionHeader title="Default sound" detail="plays when the voice is unavailable" />
      <VolumeRow
        label="Volume"
        sliderLabel="Volume of the default sound"
        volume={volumes.defaultSound}
        onChange={defaultSound => void announcementVolumeApi.saveVolumes({ defaultSound })}
      />
      <View role="radiogroup" aria-label="Default sound">
        {defaultSounds.map(({ name, label }) => (
          <SoundRow
            key={name}
            name={label}
            isPicked={!isOwnPicked && name === sound}
            onPick={() => void defaultSoundApi.pickSound(name)}
            onPlay={() => {
              const played = toAppSound(name);
              announcementPlayer.tryOut(played);
            }}
          />
        ))}
        <SectionHeader title="Your own sound" detail="only on this device" />
        {ownSound !== null && (
          <SoundRow
            name={ownSound.name}
            isPicked={isOwnPicked}
            onPick={() => void defaultSoundApi.pickOwnSound()}
            onPlay={() => {
              const played = toDeviceSound(ownSound);
              announcementPlayer.tryOut(played);
            }}
          />
        )}
      </View>
      <View style={styles.fileLine}>
        <Button
          title={ownSound === null ? 'Choose a file' : 'Choose another file'}
          icon={Folder}
          onPress={() => void chooseFile(picked => defaultSoundApi.saveOwnSound(picked))}
        />
      </View>
    </>
  );
}

const useStyles = themedStyles(colors => ({
  fileLine: {
    justifyContent: 'center',
    minHeight: 54,
    paddingHorizontal: cardPadding,
    borderBottomWidth: 1,
    borderColor: colors.border,
  },
}));

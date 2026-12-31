import Play from 'lucide-react-native/icons/play';
import { StyleSheet, View } from 'react-native';

import { useAppClients } from '../../app.context';
import { IconButton } from '../../form/components/IconButton.component';
import { testSentence } from '../default-sound.helpers';
import { useAnnouncementVolumes } from '../hooks/use-announcement-volumes.hook';
import { VolumeRow } from './VolumeRow.component';

export function VoiceVolume() {
  const { announcementVolumeApi, announcementPlayer } = useAppClients();
  const volumes = useAnnouncementVolumes();

  if (volumes === null) {
    return null;
  }

  return (
    <VolumeRow
      label="Voice volume"
      sliderLabel="Volume of the voice"
      volume={volumes.voice}
      onChange={voice => void announcementVolumeApi.saveVolumes({ voice })}
    >
      <View style={styles.play}>
        <IconButton
          isInBar
          label="Play the voice"
          icon={Play}
          onPress={() => announcementPlayer.tryOut(testSentence)}
        />
      </View>
    </VolumeRow>
  );
}

const styles = StyleSheet.create({
  play: { marginLeft: -9, marginRight: -10 },
});

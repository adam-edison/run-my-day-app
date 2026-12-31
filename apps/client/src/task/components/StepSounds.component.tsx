import { toStepStartText } from '@run-my-day/core/announcement';
import { toStartSounds } from '@run-my-day/core/task';
import { useState } from 'react';

import { AddRowButton } from '../../form/components/AddRowButton.component';
import { SortableEntryList } from '../../form/components/SortableEntryList.component';
import { PageNote } from '../../layout/components/PageNote.component';
import { SectionHeader } from '../../layout/components/SectionHeader.component';
import { useTrackFiles } from '../../own-sound/hooks/use-track-files.hook';
import { useStartSoundList } from '../hooks/use-start-sound-list.hook';
import { useStartSoundPlayer } from '../hooks/use-start-sound-player.hook';
import { toShownStartSounds } from '../shown-start-sounds.helpers';
import type { NewStartSound, StepSoundsProps } from '../step-sounds.domain';
import { AddSoundSheet } from './AddSoundSheet.component';
import { SoundTrackSheet } from './SoundTrackSheet.component';
import { StartSoundRow } from './StartSoundRow.component';

export function StepSounds({ step, ownSounds, stepActions, canEdit }: StepSoundsProps) {
  const [openSheet, setOpenSheet] = useState<'sound' | 'track' | null>(null);
  const startSounds = toStartSounds({ id: step.key, startSounds: step.startSounds });
  const tracks = startSounds.filter(sound => sound.type === 'track');
  const { lookedUpIds, files } = useTrackFiles(tracks);
  const playSound = useStartSoundPlayer(files);
  const shownSounds = toShownStartSounds(startSounds, { ownSounds, lookedUpIds, files });
  const shownIds = shownSounds.map(({ key }) => key);
  const list = useStartSoundList(step, shownIds, stepActions);
  const hasAnnouncement = startSounds.some(({ type }) => type === 'announcement');
  const sheetProps = {
    onAdd: (sound: NewStartSound) => {
      list.addSound(sound);
      setOpenSheet(null);
    },
    onClose: () => setOpenSheet(null),
  };

  return (
    <>
      <SectionHeader title="Sounds and vibrations" />
      {shownSounds.length === 0 ? (
        <PageNote>Nothing plays when this step starts.</PageNote>
      ) : (
        <SortableEntryList
          label="Sounds and vibrations"
          entries={shownSounds}
          canSort={canEdit}
          entryActions={list}
          renderEntry={(shown, index) => (
            <StartSoundRow
              shown={shown}
              index={index}
              announcementText={toStepStartText(step.title)}
              canEdit={canEdit}
              onMove={list.moveSound}
              onPlay={sound => void playSound(sound)}
              onRemove={list.removeSound}
            />
          )}
        />
      )}
      <AddRowButton
        label="Add a sound"
        isOpen={openSheet !== null}
        canAdd={canEdit}
        onPress={() => setOpenSheet('sound')}
      />
      <AddRowButton
        label="Add a vibration"
        canAdd={canEdit}
        onPress={() => list.addSound({ type: 'vibration' })}
      />
      {!hasAnnouncement && (
        <AddRowButton
          label="Add the announcement"
          canAdd={canEdit}
          onPress={list.addAnnouncement}
        />
      )}
      <AddSoundSheet
        isOpen={openSheet === 'sound'}
        ownSounds={ownSounds}
        onOpenTracks={() => setOpenSheet('track')}
        {...sheetProps}
      />
      <SoundTrackSheet isOpen={openSheet === 'track'} {...sheetProps} />
    </>
  );
}

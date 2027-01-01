import { defaultSounds } from '@run-my-day/core/announcement';
import { View } from 'react-native';

import { OpenRow } from '../../layout/components/OpenRow.component';
import { PageNote } from '../../layout/components/PageNote.component';
import { Sheet } from '../../layout/components/Sheet.component';
import { SheetHeading } from '../../layout/components/SheetHeading.component';
import type { AddSoundSheetProps } from '../step-sounds.domain';
import { SoundChoice } from './SoundChoice.component';

export function AddSoundSheet({
  isOpen,
  ownSounds,
  onAdd,
  onOpenTracks,
  onClose,
}: AddSoundSheetProps) {
  return (
    <Sheet title="Add a sound" isOpen={isOpen} onClose={onClose}>
      <SheetHeading title="Your own sounds" />
      {ownSounds.length === 0 ? (
        <PageNote>Add your sound files in Music, under Sounds.</PageNote>
      ) : (
        <View role="list" aria-label="Your own sounds">
          {ownSounds.map(({ id, name, fileMilliseconds }) => (
            <SoundChoice
              key={id}
              name={name}
              sound={{ type: 'ownSound', ownSoundId: id }}
              isMissing={fileMilliseconds === null}
              onAdd={onAdd}
            />
          ))}
        </View>
      )}
      <SheetHeading title="Music" />
      <OpenRow label="A track from your Library" onPress={onOpenTracks} />
      <SheetHeading title="Built-in sounds" />
      <View role="list" aria-label="Built-in sounds">
        {defaultSounds.map(({ name, label }) => (
          <SoundChoice
            key={name}
            name={label}
            sound={{ type: 'builtInSound', name }}
            onAdd={onAdd}
          />
        ))}
      </View>
    </Sheet>
  );
}

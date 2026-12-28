import { View } from 'react-native';

import { PageNote } from '../../layout/components/PageNote.component';
import { Sheet } from '../../layout/components/Sheet.component';
import { SheetHeading } from '../../layout/components/SheetHeading.component';
import type { BlockAddSheetProps } from '../block.domain';
import { BlockChoiceRow } from './BlockChoiceRow.component';

export function BlockAddSheet({ isOpen, choices, onAdd, onClose }: BlockAddSheetProps) {
  const sections = [
    { title: 'Routines', emptyText: 'No routines yet.', choices: choices.routines },
    { title: 'Task views', emptyText: 'No task views yet.', choices: choices.views },
  ];

  return (
    <Sheet title="Add to the block" isOpen={isOpen} onClose={onClose}>
      {sections.map(section => (
        <View key={section.title}>
          <SheetHeading title={section.title} />
          {section.choices.length === 0 && <PageNote>{section.emptyText}</PageNote>}
          <View role="list" aria-label={section.title}>
            {section.choices.map((choice, index) => (
              <BlockChoiceRow
                key={index}
                choice={choice}
                onPress={() => {
                  onAdd(choice.content);
                  onClose();
                }}
              />
            ))}
          </View>
        </View>
      ))}
    </Sheet>
  );
}

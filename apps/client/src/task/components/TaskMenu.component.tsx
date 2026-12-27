import Archive from 'lucide-react-native/icons/archive';
import Calendar from 'lucide-react-native/icons/calendar';
import CalendarArrowRight from 'lucide-react-native/icons/calendar-arrow-right';
import SkipForward from 'lucide-react-native/icons/skip-forward';
import Sun from 'lucide-react-native/icons/sun';
import Sunrise from 'lucide-react-native/icons/sunrise';
import X from 'lucide-react-native/icons/x';
import { View } from 'react-native';

import { MenuIcon } from '../../layout/components/MenuIcon.component';
import { MenuItem } from '../../layout/components/MenuItem.component';
import { SectionHeader } from '../../layout/components/SectionHeader.component';
import { Sheet } from '../../layout/components/Sheet.component';
import type { TaskMenuProps, TaskMenuShortcutLabels } from '../task-menu.domain';

const shortcutLabels: TaskMenuShortcutLabels = {
  today: { label: 'Today', icon: Sun },
  tomorrow: { label: 'Tomorrow', icon: Sunrise },
  nextWeek: { label: 'Next week', icon: CalendarArrowRight },
};

export function TaskMenu({ title, isOpen, choices, onChoose, onPickDate, onClose }: TaskMenuProps) {
  const { canChangeDue, dates, hasNextDate, canRemoveDate } = choices;

  return (
    <Sheet title={title} isOpen={isOpen} onClose={onClose}>
      {canChangeDue && (
        <>
          <SectionHeader title="Due" />
          <View role="menu" aria-label="Due">
            {dates.map(({ shortcut, due }) => {
              const { label, icon } = shortcutLabels[shortcut];
              return (
                <MenuItem
                  key={shortcut}
                  label={label}
                  leading={<MenuIcon icon={icon} />}
                  onPress={() => onChoose({ type: 'save', fields: { due } })}
                />
              );
            })}
            {hasNextDate && (
              <MenuItem
                label="Next date"
                leading={<MenuIcon icon={SkipForward} />}
                onPress={() => onChoose({ type: 'nextDate' })}
              />
            )}
            <MenuItem
              label="Pick a date"
              leading={<MenuIcon icon={Calendar} />}
              onPress={onPickDate}
            />
            {canRemoveDate && (
              <MenuItem
                label="No date"
                leading={<MenuIcon icon={X} />}
                onPress={() => onChoose({ type: 'save', fields: { due: null, repeat: null } })}
              />
            )}
          </View>
        </>
      )}
      <SectionHeader title="Task" />
      <View role="menu" aria-label="Task">
        <MenuItem
          label="Archive"
          leading={<MenuIcon icon={Archive} />}
          onPress={() => onChoose({ type: 'save', fields: { status: 'archived' } })}
        />
      </View>
    </Sheet>
  );
}

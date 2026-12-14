import CalendarDays from 'lucide-react-native/icons/calendar-days';
import Clock from 'lucide-react-native/icons/clock';
import X from 'lucide-react-native/icons/x';
import { Platform } from 'react-native';

import { FormField } from '../../form/components/FormField.component';
import { IconButton } from '../../form/components/IconButton.component';
import { useEnterKey } from '../../form/hooks/use-enter-key.hook';
import { type DueFieldInputProps, dueFieldTexts } from '../due.domain';

const pickerIcons = { date: CalendarDays, time: Clock };

export function DueFieldInput({
  field,
  fieldRef,
  value,
  errorMessage,
  canEdit,
  onChangeText,
  onFocus,
  onOpen,
  onClear,
}: DueFieldInputProps) {
  const texts = dueFieldTexts[field];
  const enterProps = useEnterKey(onOpen);
  const pressProps = Platform.OS === 'web' ? { onClick: onOpen } : { onPress: onOpen };

  return (
    <FormField
      ref={fieldRef}
      label={texts.label}
      placeholder={texts.placeholder}
      value={value}
      errorMessage={errorMessage}
      isRequired={false}
      editable={canEdit}
      onChangeText={onChangeText}
      onFocus={onFocus}
      {...enterProps}
      {...pressProps}
      trailing={
        <>
          {value !== '' && (
            <IconButton
              label={texts.clearLabel}
              icon={X}
              disabled={!canEdit}
              isSkippedByTab
              onPress={onClear}
            />
          )}
          <IconButton
            label={texts.openLabel}
            icon={pickerIcons[field]}
            disabled={!canEdit}
            isSkippedByTab
            onPress={onOpen}
          />
        </>
      }
    />
  );
}

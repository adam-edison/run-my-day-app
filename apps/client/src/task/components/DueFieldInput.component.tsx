import CalendarDays from 'lucide-react-native/icons/calendar-days';
import X from 'lucide-react-native/icons/x';
import { Platform } from 'react-native';

import { FormField } from '../../form/components/FormField.component';
import { IconButton } from '../../form/components/IconButton.component';
import { useEnterKey } from '../../form/hooks/use-enter-key.hook';
import type { DueFieldInputProps } from '../due.domain';
import { OverduePill } from './OverduePill.component';

export function DueFieldInput({
  fieldRef,
  value,
  valueStyle,
  isOverdue,
  errorMessage,
  canEdit,
  onFocus,
  onOpen,
  onClear,
}: DueFieldInputProps) {
  const enterProps = useEnterKey(onOpen);
  const pressProps = Platform.OS === 'web' ? { onClick: onOpen } : { onPress: onOpen };

  return (
    <FormField
      ref={fieldRef}
      label="Due"
      valueBadge={
        isOverdue ? { content: <OverduePill text={value} />, description: 'Overdue' } : undefined
      }
      placeholder="No due date"
      value={value}
      valueStyle={valueStyle}
      errorMessage={errorMessage}
      isRequired={false}
      editable={canEdit}
      focusable={canEdit}
      inputMode="none"
      showSoftInputOnFocus={false}
      onFocus={onFocus}
      {...enterProps}
      {...pressProps}
      trailing={
        <>
          {value !== '' && (
            <IconButton
              label="Clear the due date"
              icon={X}
              disabled={!canEdit}
              isSkippedByTab
              onPress={onClear}
            />
          )}
          <IconButton
            label="Open the due date dialog"
            icon={CalendarDays}
            disabled={!canEdit}
            isSkippedByTab
            onPress={onOpen}
          />
        </>
      }
    />
  );
}

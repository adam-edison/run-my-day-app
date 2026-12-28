import type {
  ListCondition,
  ListConditionChange,
  ListFieldSet,
  ListFilterEdit,
  ListFilterPlace,
  ListGroup,
  ListSort,
  ListSortEdit,
} from '@run-my-day/core/list-query';
import type { PropsWithChildren, ReactNode } from 'react';

import type { MoreMenuProps } from '../form/form.domain';

export interface FilterIdsProps<Property extends string> {
  condition: ListCondition<Property>;
  onChange: (change: ListConditionChange<Property>) => void;
}

export interface FilterFields<Property extends string> {
  fieldSet: ListFieldSet<Property>;
  labels: Record<Property, string>;
  order: readonly Property[];
  minuteFields: readonly Property[];
  optionLabels: Record<string, string>;
  renderIds?: (props: FilterIdsProps<Property>) => ReactNode;
  renderValues?: (props: FilterIdsProps<Property>) => ReactNode;
  listValues?: (property: Property) => string[];
}

export interface SortFields<Property extends string> {
  labels: Record<Property, string>;
  order: readonly Property[];
  soleProperty?: Property;
  noSortText: string;
}

export interface FilterBuilderProps<Property extends string> {
  filter: ListGroup<Property>;
  fields: FilterFields<Property>;
  matchText: string | null;
  onEdit: (edit: ListFilterEdit<Property>) => void;
}

export interface FilterGroupProps<Property extends string> {
  group: ListGroup<Property>;
  groupPath: number[];
  fields: FilterFields<Property>;
  onEdit: (edit: ListFilterEdit<Property>) => void;
}

export interface FilterConditionRowProps<Property extends string> {
  condition: ListCondition<Property>;
  place: ListFilterPlace;
  fields: FilterFields<Property>;
  onEdit: (edit: ListFilterEdit<Property>) => void;
}

export interface FilterValueFieldProps<Property extends string> extends FilterIdsProps<Property> {
  fields: FilterFields<Property>;
}

export interface FilterConnectorProps<Property extends string> {
  index: number;
  group: ListGroup<Property>;
  groupPath: number[];
  onEdit: (edit: ListFilterEdit<Property>) => void;
}

export interface SortListProps<Property extends string> {
  sorts: ListSort<Property>[];
  fields: SortFields<Property>;
  onEdit: (edit: ListSortEdit<Property>) => void;
}

export type QuerySheet = 'filter' | 'sort';

export interface QueryCounts {
  conditionCount: number;
  sortCount: number;
  onOpenSheet: (sheet: QuerySheet) => void;
}

export interface QueryCountProps {
  count: number;
}

export interface QueryMenuProps extends QueryCounts, Pick<MoreMenuProps, 'buttonRef'> {
  renderOtherItems: (closeMenu: () => void) => ReactNode;
}

export interface QueryLineProps extends PropsWithChildren<QueryCounts> {
  sortText?: string;
}

export interface QuerySheetsProps<Property extends string, SortProperty extends string> {
  openSheet: QuerySheet | null;
  filterBuilderProps: FilterBuilderProps<Property>;
  sortListProps: SortListProps<SortProperty>;
  sortDialog?: ReactNode;
  onClose: () => void;
}

export interface ChoiceMenuButtonProps<Value extends string> {
  label: string;
  value: Value;
  choices: readonly FilterChoice<Value>[];
  onChoose: (value: Value) => void;
}

export interface FilterChoice<Value extends string> {
  value: Value;
  label: string;
  spokenLabel?: string;
}

export interface ToggleChoicesProps {
  label: string;
  values: string[];
  choices: readonly FilterChoice<string>[];
  onChange: (values: string[]) => void;
}

export type FilterChosenValuesProps = PropsWithChildren<{
  label: string;
  values: string[];
  choices: ToggleChoicesProps['choices'];
  onChange: (change: { type: 'value'; value: string[] }) => void;
  onAdd: () => void;
}>;

export interface FilterValuePickerProps {
  title: string;
  values: string[];
  chosenValues: string[];
  onToggle: (value: string) => void;
  onClose: () => void;
}

export interface FilterValueRowProps {
  value: string;
  isChosen: boolean;
  onToggle: () => void;
}

export interface FilterTextInputProps {
  label: string;
  value: string;
  placeholder?: string;
  onChangeText: (text: string) => void;
}

export interface FilterNumberInputProps {
  label: string;
  placeholder?: string;
  value: number | undefined;
  scale: number;
  onChange: (value: number | undefined) => void;
}

export interface FilterAddButtonProps {
  label: string;
  accessibleLabel?: string;
  onPress: () => void;
}

export interface RemoveButtonProps {
  label: string;
  onPress: () => void;
}

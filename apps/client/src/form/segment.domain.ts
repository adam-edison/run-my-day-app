export interface SegmentChoice<Value extends string> {
  value: Value;
  label: string;
}

export interface SegmentFieldProps<Value extends string> {
  label: string;
  choices: SegmentChoice<Value>[];
  chosenValue: Value;
  onChoose: (value: Value) => void;
}

export interface PartsFit {
  overlaps: string[];
  outside: string[];
  cut: string[];
  shortRows: string[];
}

export interface ShownPart {
  name: string;
  path: string;
  isText: boolean;
  isRow: boolean;
  isCut: boolean;
  isSticky: boolean;
  fullHeight: number;
  left: number;
  right: number;
  top: number;
  bottom: number;
}

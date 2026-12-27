export type ScreenEnd = 'top' | 'bottom';

export interface ScreenFit {
  overlapping: string[];
  outsideWidth: string[];
  cutOff: string[];
  tooLow: string[];
  covered: string[];
  unreachable: string[];
  isPageInsideScreenWidth: boolean;
}

export interface PressPart {
  name: string;
  isCovered: boolean;
  isUnreachable: boolean;
}

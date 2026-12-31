export const SPACE_LIMIT_STEP = 100;
export const LOWEST_SPACE_LIMIT = 400;
export const defaultSpaceLimit = 600;

export const BYTES_PER_MEGABYTE = 1_000_000;
export const MEGABYTES_PER_GIGABYTE = 1000;

export interface SizeAmount {
  text: string;
  unit: 'MB' | 'GB';
}

export function readSamples(bytes: ArrayBuffer): Int16Array {
  return new Int16Array(bytes.slice(44));
}

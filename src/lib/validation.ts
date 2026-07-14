// R2/R3: names are collected as "first and last" — require at least two words.
export function isValidPersonName(name: string): boolean {
  return name.trim().split(/\s+/).filter(Boolean).length >= 2;
}

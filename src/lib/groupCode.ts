// Lowercase a–z + 2–9, dropping l/o/0/1 since they're easy to misread/mistype.
const CODE_CHARSET = 'abcdefghijkmnpqrstuvwxyz23456789';
const CODE_LENGTH = 9;
const GROUP_SIZE = 3;

export function generateGroupCode(): string {
  const chars = Array.from(
    { length: CODE_LENGTH },
    () => CODE_CHARSET[Math.floor(Math.random() * CODE_CHARSET.length)]
  );
  const groups: string[] = [];
  for (let i = 0; i < chars.length; i += GROUP_SIZE) {
    groups.push(chars.slice(i, i + GROUP_SIZE).join(''));
  }
  return groups.join('-');
}

const GROUP_CODE_PATTERN = /^[a-z0-9]{3}-[a-z0-9]{3}-[a-z0-9]{3}$/;

export function isValidGroupCodeFormat(code: string): boolean {
  return GROUP_CODE_PATTERN.test(code);
}

/** Formats raw typed input into the "xxx-xxx-xxx" shape as the user types. */
export function formatGroupCodeInput(raw: string): string {
  const clean = raw
    .toLowerCase()
    .replace(/[^a-z0-9]/g, '')
    .slice(0, CODE_LENGTH);
  return clean.match(/.{1,3}/g)?.join('-') ?? clean;
}

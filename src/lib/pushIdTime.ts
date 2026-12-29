const PUSH_CHARS = "-0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ_abcdefghijklmnopqrstuvwxyz"

/** Firebase push keys start with their creation time. 0 when the key is not one. */
export function pushIdTime(key: string): number {
  if (key.length !== 20) return 0
  return [...key.slice(0, 8)].reduce((time, char) => time * 64 + PUSH_CHARS.indexOf(char), 0)
}

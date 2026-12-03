/**
 * The letters picked for a Learn lesson. The list is lowercase and in
 * alphabetical order, and it always keeps at least one letter.
 */

/** Adds the letter, or takes it out unless it is the last one. */
export function toggleLetter(picked: string[], letter: string): string[] {
  if (!picked.includes(letter)) return [...picked, letter].sort()
  if (picked.length === 1) return picked
  return picked.filter(l => l !== letter)
}

/** True when every letter in `all` is picked. */
export function allPicked(picked: string[], all: readonly string[]): boolean {
  return all.every(l => picked.includes(l))
}

/**
 * Select all: picks every letter. When all are already picked, it clears
 * them and keeps only the first letter, because a lesson needs one.
 */
export function toggleAll(picked: string[], all: readonly string[]): string[] {
  const sorted = [...all].sort()
  return allPicked(picked, all) ? sorted.slice(0, 1) : sorted
}

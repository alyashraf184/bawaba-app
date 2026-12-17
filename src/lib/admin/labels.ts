/**
 * Splits pasted unit names (one per line) into clean, unique labels.
 * Whitespace inside a name is collapsed; blank lines are dropped.
 */
export function parseLabels(text: string): string[] {
  const seen = new Set<string>();
  for (const line of text.split(/\r?\n/)) {
    const label = line.trim().replace(/\s+/g, " ");
    if (label) seen.add(label);
  }
  return [...seen];
}

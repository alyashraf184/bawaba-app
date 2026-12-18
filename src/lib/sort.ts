/** Sorts names the way people expect: "2-101" before "10-101", "Villa 2" before "Villa 10". */
const collator = new Intl.Collator(undefined, { numeric: true, sensitivity: "base" });

export function byName<T>(name: (item: T) => string): (a: T, b: T) => number {
  return (a, b) => collator.compare(name(a), name(b));
}

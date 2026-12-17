/** Sorts names the way people expect: "Villa 2" before "Villa 10". */
const collator = new Intl.Collator(undefined, { numeric: true, sensitivity: "base" });

export function byName<T>(name: (item: T) => string): (a: T, b: T) => number {
  return (a, b) => collator.compare(name(a), name(b));
}

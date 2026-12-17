/**
 * Text someone typed (a name, a unit, an email) shown inside other text.
 * <bdi> keeps its own direction, so "Nour H." stays "Nour H." in an Arabic
 * sentence. Text with no letters at all ("52-101") gives the browser nothing
 * to go by, so it is set left-to-right; otherwise the browser decides.
 */
export function TypedText({ children }: { children: string }) {
  return <bdi dir={/\p{L}/u.test(children) ? undefined : "ltr"}>{children}</bdi>;
}

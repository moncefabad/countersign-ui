/**
 * Accessible-name matcher that ignores whitespace around commas. Row names use screen-reader commas between
 * block-level parts; Chrome and jsdom differ only in the spaces they put around them.
 */
export function nameRe(name: string, { prefix = false } = {}) {
  const body = name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&").replace(/\s*,\s*/g, "\\s*,\\s*");
  return new RegExp(`^${body}${prefix ? "" : "$"}`);
}

/** Typographer's quotes for plain-typed copy: it’s, ‘dual brain.’ */
export function curlQuotes(text: string): string {
  return text
    .replace(/(\w)'/g, "$1\u2019")
    .replace(/'(\w)/g, "\u2018$1")
    .replace(/'/g, "\u2019");
}

/** Splits a summary into its leading display sentence and following body text. */
export function splitLead(text: string): [string, string] {
  const at = text.indexOf(". ");
  return at === -1 ? [text, ""] : [text.slice(0, at + 1), text.slice(at + 2)];
}

/** Normalizes a label into a safe HTML id slug. */
export function slugOf(value: string): string {
  return value.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
}

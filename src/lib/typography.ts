/** Typographer's quotes for plain-typed copy: it’s, ‘dual brain.’ */
export function curlQuotes(text: string): string {
  return text
    .replace(/(\w)'/g, "$1\u2019")
    .replace(/'(\w)/g, "\u2018$1")
    .replace(/'/g, "\u2019");
}

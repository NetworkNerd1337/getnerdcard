/** A search term for LIKE that finds exactly what was typed. "%" and "_" are wildcards there, and "\\" escapes. */
export function likeTerm(text: string): string {
  return `%${text.replace(/[\\%_]/g, "\\$&")}%`;
}

export type SearchParams = Promise<Record<string, string | string[] | undefined>>;

export function pageNumber(query: string | string[] | undefined) {
  return Math.max(1, Math.min(100000, Number.parseInt(typeof query === 'string' ? query : '', 10) || 1));
}

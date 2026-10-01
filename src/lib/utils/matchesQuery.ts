export interface MatchFilterOptions {
  year?: string;
  from?: string;
  to?: string;
  field_id?: string;
  video?: string;
  result?: string;
}

export function calculatePaginationRange(page: number, perPage: number): { from: number; to: number } {
  const safePage = Math.max(1, page);
  const from = (safePage - 1) * perPage;
  const to = from + perPage - 1;
  return { from, to };
}

export function applyMatchFiltersToQuery<T>(query: T & any, filters: MatchFilterOptions): T & any {
  let q = query;

  if (filters.year) {
    q = q.gte("date", `${filters.year}-01-01`).lte("date", `${filters.year}-12-31`);
  }
  if (filters.from) {
    q = q.gte("date", filters.from);
  }
  if (filters.to) {
    q = q.lte("date", filters.to);
  }
  if (filters.field_id) {
    q = q.eq("field_id", filters.field_id);
  }
  if (filters.video === "with") {
    q = q.not("video_url", "is", null).neq("video_url", "");
  } else if (filters.video === "without") {
    q = q.or("video_url.is.null,video_url.eq.''");
  }
  if (filters.result) {
    q = q.eq("result", filters.result);
  }

  return q;
}

export function extractAvailableYears(
  yearlyTotals: { year: number | null }[] | null | undefined
): number[] {
  return (yearlyTotals ?? [])
    .map((r) => r.year)
    .filter((y): y is number => y !== null && !isNaN(y))
    .sort((a, b) => b - a);
}

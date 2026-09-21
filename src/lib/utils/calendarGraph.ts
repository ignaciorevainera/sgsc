export interface MatchSummary {
  id: string;
  date: string;
  result: "light" | "dark" | "draw";
  fieldName: string;
  lightPlayers: string[];
  darkPlayers: string[];
}

export interface GraphDay {
  date: string;
  dayOfWeek: number;
  inYear: boolean;
  match: MatchSummary | null;
}

export interface GraphWeek {
  days: GraphDay[];
}

export interface YearStats {
  total: number;
  lightWins: number;
  darkWins: number;
  draws: number;
}

function toDateString(d: Date): string {
  const y = d.getUTCFullYear();
  const m = String(d.getUTCMonth() + 1).padStart(2, "0");
  const day = String(d.getUTCDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

function extractMatchSummary(raw: {
  id: string;
  date: string;
  result: string;
  fields?: { name: string } | null;
  match_players?: { team: string; players?: { nickname: string } | null }[] | null;
}): MatchSummary {
  return {
    id: raw.id,
    date: raw.date,
    result: raw.result as MatchSummary["result"],
    fieldName: raw.fields?.name ?? "Cancha desconocida",
    lightPlayers: (raw.match_players ?? [])
      .filter((mp) => mp.team === "light")
      .map((mp) => mp.players?.nickname ?? "Jugador")
      .sort((a, b) => a.localeCompare(b)),
    darkPlayers: (raw.match_players ?? [])
      .filter((mp) => mp.team === "dark")
      .map((mp) => mp.players?.nickname ?? "Jugador")
      .sort((a, b) => a.localeCompare(b)),
  };
}

export function buildGraphData(matches: any[], year: number): GraphWeek[] {
  const matchMap = new Map<string, MatchSummary>();
  for (const m of matches) {
    const dateStr = m.date;
    if (dateStr && dateStr.startsWith(String(year))) {
      matchMap.set(dateStr, extractMatchSummary(m));
    }
  }

  const jan1 = new Date(Date.UTC(year, 0, 1));
  const startDow = jan1.getUTCDay();
  const cursor = new Date(jan1);
  cursor.setUTCDate(cursor.getUTCDate() - startDow);

  const weeks: GraphWeek[] = [];
  for (let w = 0; w < 53; w++) {
    const days: GraphDay[] = [];
    for (let d = 0; d < 7; d++) {
      const dateStr = toDateString(cursor);
      const inYear = cursor.getUTCFullYear() === year;
      days.push({
        date: dateStr,
        dayOfWeek: cursor.getUTCDay(),
        inYear,
        match: inYear ? (matchMap.get(dateStr) ?? null) : null,
      });
      cursor.setUTCDate(cursor.getUTCDate() + 1);
    }
    weeks.push({ days });
  }

  return weeks;
}

export function getYearStats(matches: any[], year: number): YearStats {
  const yearStr = String(year);
  const yearMatches = matches.filter((m) => m.date?.startsWith(yearStr));
  return {
    total: yearMatches.length,
    lightWins: yearMatches.filter((m) => m.result === "light").length,
    darkWins: yearMatches.filter((m) => m.result === "dark").length,
    draws: yearMatches.filter((m) => m.result === "draw").length,
  };
}

import { describe, it, expect } from "vitest";
import { buildGraphData, getYearStats } from "@/lib/utils/calendarGraph";

const makeMatch = (date: string, result: "light" | "dark" | "draw") => ({
  id: `match-${date}`,
  date,
  result,
  field_id: "f1",
  fields: { name: "Cancha A" },
  match_players: [
    { team: "light" as const, players: { nickname: "Player1" } },
    { team: "dark" as const, players: { nickname: "Player2" } },
  ],
});

describe("buildGraphData", () => {
  it("returns 53 weeks for a year", () => {
    const weeks = buildGraphData([], 2026);
    expect(weeks.length).toBe(53);
  });

  it("each week has 7 days", () => {
    const weeks = buildGraphData([], 2026);
    weeks.forEach((week) => {
      expect(week.days.length).toBe(7);
    });
  });

  it("marks days with matches using correct result", () => {
    const matches = [makeMatch("2026-03-15", "light")];
    const weeks = buildGraphData(matches, 2026);
    const allDays = weeks.flatMap((w) => w.days);
    const march15 = allDays.find((d) => d.date === "2026-03-15");
    expect(march15).toBeDefined();
    expect(march15!.match).toBeDefined();
    expect(march15!.match!.result).toBe("light");
    expect(march15!.match!.fieldName).toBe("Cancha A");
    expect(march15!.match!.lightPlayers).toEqual(["Player1"]);
    expect(march15!.match!.darkPlayers).toEqual(["Player2"]);
  });

  it("days outside the year are marked inactive", () => {
    const weeks = buildGraphData([], 2026);
    const allDays = weeks.flatMap((w) => w.days);
    const activeDays = allDays.filter((d) => d.inYear);
    expect(activeDays.length).toBe(365);
  });
});

describe("getYearStats", () => {
  it("counts results correctly", () => {
    const matches = [
      makeMatch("2026-01-10", "light"),
      makeMatch("2026-02-20", "dark"),
      makeMatch("2026-03-15", "draw"),
      makeMatch("2026-04-01", "light"),
      makeMatch("2025-12-01", "light"),
    ];
    const stats = getYearStats(matches, 2026);
    expect(stats.total).toBe(4);
    expect(stats.lightWins).toBe(2);
    expect(stats.darkWins).toBe(1);
    expect(stats.draws).toBe(1);
  });
});

import { unwrapRelation } from "@/lib/supabase";
import { calculatePercentage } from "@/lib/utils/math";

export interface TeamColorStats {
  played: number;
  wins: number;
  points: number;
  winRate: number;
}

export function computeColorStats(
  entries: { team: string; match: unknown }[],
): { light: TeamColorStats; dark: TeamColorStats } {
  const colorStats = {
    light: { played: 0, wins: 0, points: 0 },
    dark: { played: 0, wins: 0, points: 0 },
  };

  entries.forEach((entry) => {
    const matchData = unwrapRelation(
      entry.match as { result: string } | { result: string }[],
    );

    if (!matchData?.result) return;

    const result = matchData.result;
    const myTeam = entry.team?.toLowerCase().trim();
    if (myTeam !== "light" && myTeam !== "dark") return;

    const stats = colorStats[myTeam];
    stats.played++;

    if (result === myTeam) {
      stats.wins++;
      stats.points += 3;
    } else if (result === "draw") {
      stats.points += 1;
    }
  });

  return {
    light: {
      ...colorStats.light,
      winRate: calculatePercentage(colorStats.light.wins, colorStats.light.played),
    },
    dark: {
      ...colorStats.dark,
      winRate: calculatePercentage(colorStats.dark.wins, colorStats.dark.played),
    },
  };
}

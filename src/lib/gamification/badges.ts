import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/types/database.types";
import { toOutcome } from "@/lib/stats/types";
import { computeStreaks } from "@/lib/stats/streaks";
import { rollingWinRate } from "@/lib/stats/form";
import { computeColorStats } from "@/lib/utils/colorStats";
import { getYearFromDate, getCurrentYear } from "@/lib/utils/dateUtils";
import {
  computeBestDuoPartner,
  computeBestDuoWins,
  computeComebackStreak,
  computeBestFieldWins,
  computeNemesisWins,
  computeIronMan,
  computeSocialButterfly,
} from "./metrics";
import type { TierKey } from "./types";
import { tierIndex, TIER_STYLES } from "./types";

export type BadgeCategory =
  | "trayectoria"
  | "ganador"
  | "leyenda"
  | "rachas"
  | "duplas"
  | "consistencia"
  | "comeback"
  | "field"
  | "especial";

export interface ProgressiveBadge {
  id: string;
  name: string;
  icon: string;
  category: Exclude<BadgeCategory, "especial">;
  description: string;
  metric: string;
  tiers: { tier: TierKey; threshold: number }[];
}

export interface SpecialBadge {
  id: string;
  name: string;
  icon: string;
  category: "especial";
  description: string;
  howToGet: string;
  style: string;
}

export const PROGRESSIVE_BADGES: ProgressiveBadge[] = [
  {
    id: "trayectoria",
    name: "Trayectoria",
    icon: "material-symbols:footprint",
    category: "trayectoria",
    description: "Reconoce la participación constante en partidos del club.",
    metric: "Partidos jugados",
    tiers: [
      { tier: "bronze", threshold: 5 },
      { tier: "silver", threshold: 10 },
      { tier: "gold", threshold: 15 },
      { tier: "platinum", threshold: 20 },
      { tier: "sapphire", threshold: 25 },
      { tier: "ruby", threshold: 30 },
      { tier: "emerald", threshold: 35 },
      { tier: "diamond", threshold: 40 },
    ],
  },
  {
    id: "ganador",
    name: "Ganador",
    icon: "material-symbols:trophy",
    category: "ganador",
    description: "Premia la acumulación de victorias a lo largo del tiempo.",
    metric: "Victorias totales",
    tiers: [
      { tier: "bronze", threshold: 3 },
      { tier: "silver", threshold: 5 },
      { tier: "gold", threshold: 7 },
      { tier: "platinum", threshold: 10 },
      { tier: "sapphire", threshold: 15 },
      { tier: "ruby", threshold: 17 },
      { tier: "emerald", threshold: 20 },
      { tier: "diamond", threshold: 25 },
    ],
  },
  {
    id: "leyenda",
    name: "Leyenda",
    icon: "material-symbols:workspace-premium",
    category: "leyenda",
    description: "Celebra la acumulación de puntos en la historia del club.",
    metric: "Puntos totales",
    tiers: [
      { tier: "bronze", threshold: 10 },
      { tier: "silver", threshold: 15 },
      { tier: "gold", threshold: 20 },
      { tier: "platinum", threshold: 25 },
      { tier: "sapphire", threshold: 30 },
      { tier: "ruby", threshold: 35 },
      { tier: "emerald", threshold: 40 },
      { tier: "diamond", threshold: 50 },
    ],
  },
  {
    id: "rachas",
    name: "Rachas",
    icon: "material-symbols:local-fire-department",
    category: "rachas",
    description: "Premia las rachas ganadoras consecutivas.",
    metric: "Racha de victorias",
    tiers: [
      { tier: "bronze", threshold: 3 },
      { tier: "silver", threshold: 5 },
      { tier: "gold", threshold: 7 },
    ],
  },
  {
    id: "duplas",
    name: "Duplas",
    icon: "material-symbols:group-add",
    category: "duplas",
    description: "Celebra la química con un compañero constante.",
    metric: "Victorias con mismo compañero",
    tiers: [
      { tier: "bronze", threshold: 5 },
      { tier: "silver", threshold: 10 },
      { tier: "gold", threshold: 15 },
    ],
  },
  {
    id: "consistencia",
    name: "Consistencia",
    icon: "material-symbols:calendar-month",
    category: "consistencia",
    description: "Reconoce la participación sostenida en la temporada.",
    metric: "Partidos jugados (temporada)",
    tiers: [
      { tier: "bronze", threshold: 10 },
      { tier: "silver", threshold: 20 },
      { tier: "gold", threshold: 30 },
    ],
  },
  {
    id: "comeback",
    name: "Remontada",
    icon: "material-symbols:restart-alt",
    category: "comeback",
    description: "Premia levantarse tras una derrota.",
    metric: "Victorias seguidas tras derrota",
    tiers: [
      { tier: "bronze", threshold: 3 },
      { tier: "silver", threshold: 5 },
    ],
  },
  {
    id: "field",
    name: "Dueño de la Cancha",
    icon: "material-symbols:stadium",
    category: "field",
    description: "Domina una sede específica.",
    metric: "Victorias en una cancha",
    tiers: [
      { tier: "bronze", threshold: 10 },
      { tier: "silver", threshold: 15 },
      { tier: "gold", threshold: 20 },
    ],
  },
];

export const SPECIAL_BADGES: SpecialBadge[] = [
  {
    id: "nemesis",
    name: "Némesis",
    icon: "material-symbols:swords",
    category: "especial",
    description: "Dominio sobre un rival específico.",
    howToGet: "Vencer al mismo rival 5 o más veces.",
    style: "bg-red-50 text-red-700 border-red-400 dark:bg-red-950/60 dark:text-red-300 dark:border-red-700",
  },
  {
    id: "clutch-king",
    name: "Sangre Fría",
    icon: "material-symbols:whatshot",
    category: "especial",
    description: "Rendimiento máximo en los últimos partidos.",
    howToGet: "Lograr 80%+ de victorias en los últimos 5 partidos.",
    style: "bg-amber-50 text-amber-800 border-amber-400 dark:bg-amber-950/60 dark:text-amber-300 dark:border-amber-700",
  },
  {
    id: "iron-man",
    name: "Hombre de Hierro",
    icon: "material-symbols:shield",
    category: "especial",
    description: "Presencia total en la temporada.",
    howToGet: "Jugar todos los partidos de la temporada actual.",
    style: "bg-cyan-50 text-cyan-800 border-cyan-400 dark:bg-cyan-950/60 dark:text-cyan-300 dark:border-cyan-700",
  },
  {
    id: "underdog",
    name: "El Tapado",
    icon: "material-symbols:pets",
    category: "especial",
    description: "Remontada de temporada completa.",
    howToGet: "Perder el primer partido de la temporada y ganar el último.",
    style: "bg-purple-50 text-purple-800 border-purple-400 dark:bg-purple-950/60 dark:text-purple-300 dark:border-purple-700",
  },
  {
    id: "social-butterfly",
    name: "Alma de la Fiesta",
    icon: "material-symbols:groups",
    category: "especial",
    description: "Juega con todos los compañeros posibles.",
    howToGet: "Jugar al menos un partido con cada jugador activo del club.",
    style: "bg-emerald-50 text-emerald-800 border-emerald-400 dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-700",
  },
  {
    id: "presentismo",
    name: "Presentismo Perfecto",
    icon: "material-symbols:event-available",
    category: "especial",
    description: "Participación en todas las temporadas del club.",
    howToGet: "Jugar al menos 3 partidos en cada temporada desde la fundación del club.",
    style: "bg-purple-50 text-purple-800 border-purple-400 dark:bg-purple-950/60 dark:text-purple-300 dark:border-purple-700",
  },
  {
    id: "especialista-claro",
    name: "Especialista Claro",
    icon: "material-symbols:sunny",
    category: "especial",
    description: "Mayor rendimiento con la camiseta clara.",
    howToGet: "Tener más victorias jugando de claro que de oscuro.",
    style: "bg-orange-50 text-orange-800 border-orange-300 dark:bg-orange-950/60 dark:text-orange-300 dark:border-orange-800",
  },
  {
    id: "especialista-oscuro",
    name: "Especialista Oscuro",
    icon: "material-symbols:dark-mode",
    category: "especial",
    description: "Mayor rendimiento con la camiseta oscura.",
    howToGet: "Tener más victorias jugando de oscuro que de claro.",
    style: "bg-indigo-50 text-indigo-800 border-indigo-400 dark:bg-indigo-950/60 dark:text-indigo-300 dark:border-indigo-700",
  },
];

export interface BadgeMetrics {
  matchesPlayed: number;
  wins: number;
  points: number;
  longestWinStreak: number;
  bestDuoWins: number;
  bestDuoPartner?: string | null;
  comebackStreak: number;
  bestFieldWins: number;
  nemesisWins: number;
  clutchWinRate: number;
  ironMan: boolean;
  underdog: boolean;
  socialButterfly: boolean;
  totalClubSeasons: number;
  playedSeasons: number;
  lightWins: number;
  darkWins: number;
}

export interface EarnedBadge {
  id: string;
  name: string;
  icon: string;
  description: string;
  howToGet: string;
  tier: TierKey | null;
  category: BadgeCategory;
}

export interface BadgeProgress {
  id: string;
  name: string;
  icon: string;
  category: BadgeCategory;
  current: number;
  nextTier: TierKey;
  nextThreshold: number;
  progress: number;
  howToGet: string;
}

const METRIC_LABELS: Record<Exclude<BadgeCategory, "especial">, string> = {
  trayectoria: "partidos jugados",
  ganador: "victorias totales",
  leyenda: "puntos históricos",
  rachas: "victorias consecutivas",
  duplas: "victorias con el mismo compañero",
  consistencia: "partidos en la temporada",
  comeback: "victorias seguidas tras una derrota",
  field: "victorias en una misma cancha",
};

export interface PlayerBadges {
  earned: EarnedBadge[];
  progress: BadgeProgress[];
  locked: LockedBadge[];
}

export type PlayerBadgeResult = PlayerBadges;

export interface LockedBadge {
  id: string;
  name: string;
  icon: string;
  description: string;
  howToGet: string;
}

function metricValue(metrics: BadgeMetrics, category: BadgeCategory): number {
  switch (category) {
    case "trayectoria":
    case "consistencia":
      return metrics.matchesPlayed;
    case "ganador":
      return metrics.wins;
    case "leyenda":
      return metrics.points;
    case "rachas":
      return metrics.longestWinStreak;
    case "duplas":
      return metrics.bestDuoWins;
    case "comeback":
      return metrics.comebackStreak;
    case "field":
      return metrics.bestFieldWins;
    default:
      return 0;
  }
}

export function computePlayerBadges(metrics: BadgeMetrics): PlayerBadges {
  const earned: EarnedBadge[] = [];
  const progress: BadgeProgress[] = [];
  for (const badge of PROGRESSIVE_BADGES) {
    const value = metricValue(metrics, badge.category);
    const tiers = [...badge.tiers].sort(
      (a, b) => tierIndex(a.tier) - tierIndex(b.tier),
    );

    let earnedTier: TierKey | null = null;
    let next: { tier: TierKey; threshold: number } | null = null;

    for (const t of tiers) {
      if (value >= t.threshold) {
        earnedTier = t.tier;
      } else {
        next = t;
        break;
      }
    }

    const metricLabel = METRIC_LABELS[badge.category];
    const duoWith = badge.category === "duplas" && metrics.bestDuoPartner ? `victorias con ${metrics.bestDuoPartner}` : metricLabel;

    if (earnedTier) {
      const earnedThreshold = tiers.find((t) => t.tier === earnedTier)?.threshold ?? 0;
      earned.push({
        id: badge.id,
        name: badge.name,
        icon: badge.icon,
        description: `${badge.name} (${TIER_STYLES[earnedTier].name})`,
        howToGet: `${earnedThreshold}+ ${duoWith}`,
        tier: earnedTier,
        category: badge.category,
      });
    }

    if (next) {
      progress.push({
        id: badge.id,
        name: badge.name,
        icon: badge.icon,
        category: badge.category,
        current: value,
        nextTier: next.tier,
        nextThreshold: next.threshold,
        progress: Math.min(100, Math.round((value / next.threshold) * 100)),
        howToGet: `${next.threshold} ${duoWith} para ${TIER_STYLES[next.tier].name}`,
      });
    }
  }

  if (metrics.nemesisWins >= 5) {
    const d = "Vencer al mismo rival 5+ veces";
    earned.push({ id: "nemesis", name: "Némesis", icon: "material-symbols:swords", description: d, howToGet: d, tier: null, category: "especial" });
  }
  if (metrics.clutchWinRate >= 80) {
    const d = "80%+ victorias en últimos 5";
    earned.push({ id: "clutch-king", name: "Sangre Fría", icon: "material-symbols:whatshot", description: d, howToGet: d, tier: null, category: "especial" });
  }
  if (metrics.ironMan) {
    const d = "Jugó todos los partidos de la temporada";
    earned.push({ id: "iron-man", name: "Hombre de Hierro", icon: "material-symbols:shield", description: d, howToGet: d, tier: null, category: "especial" });
  }
  if (metrics.underdog) {
    const d = "Ganó remontando posiciones";
    earned.push({ id: "underdog", name: "El Tapado", icon: "material-symbols:pets", description: d, howToGet: d, tier: null, category: "especial" });
  }
  if (metrics.socialButterfly) {
    const d = "Jugó con todos los jugadores activos";
    earned.push({ id: "social-butterfly", name: "Alma de la Fiesta", icon: "material-symbols:groups", description: d, howToGet: d, tier: null, category: "especial" });
  }
  if (metrics.totalClubSeasons > 1 && metrics.playedSeasons === metrics.totalClubSeasons) {
    const d = "Jugó todas las temporadas";
    earned.push({ id: "presentismo", name: "Presentismo Perfecto", icon: "material-symbols:event-available", description: d, howToGet: d, tier: null, category: "especial" });
  }
  if (metrics.lightWins > metrics.darkWins) {
    const d = "Rinde mejor de claro";
    earned.push({ id: "especialista-claro", name: "Especialista Claro", icon: "material-symbols:sunny", description: d, howToGet: d, tier: null, category: "especial" });
  } else if (metrics.darkWins > metrics.lightWins) {
    const d = "Rinde mejor de oscuro";
    earned.push({ id: "especialista-oscuro", name: "Especialista Oscuro", icon: "material-symbols:dark-mode", description: d, howToGet: d, tier: null, category: "especial" });
  }

  const earnedIds = new Set(earned.map((b) => b.id));
  const locked: LockedBadge[] = SPECIAL_BADGES.filter((s) => !earnedIds.has(s.id)).map((s) => ({
    id: s.id,
    name: s.name,
    icon: s.icon,
    description: s.description,
    howToGet: s.description,
  }));

  return { earned, progress, locked };
}

export async function fetchPlayerBadgeData(
  supabase: SupabaseClient<Database>,
  playerId: string
): Promise<{ badges: PlayerBadgeResult; nickname: string } | null> {
  const [
    { data: p },
    { data: stats },
    { data: yearly },
    { data: ownRows },
  ] = await Promise.all([
    supabase.from("players").select("nickname").eq("id", playerId).maybeSingle(),
    supabase.from("view_player_stats_all_time").select("matches_played, wins, points").eq("player_id", playerId).maybeSingle(),
    supabase.from("view_player_stats_yearly").select("year, matches_played").eq("player_id", playerId),
    supabase.from("match_players").select("match_id, team, match:matches!inner (date, result, field_id)").eq("player_id", playerId),
  ]);

  if (!p) return null;

  const own = (ownRows ?? []).map((r: any) => {
    const m = Array.isArray(r.match) ? r.match[0] : r.match;
    return {
      match_id: r.match_id,
      date: m?.date ?? "",
      team: r.team,
      result: m?.result ?? "",
      field_id: m?.field_id ?? null,
    };
  });

  const outcomes = [...own]
    .sort((a, b) => a.date.localeCompare(b.date))
    .map((r) => toOutcome(r.team, r.result));

  const { longestWin } = computeStreaks(outcomes);
  const clutchWinRate = rollingWinRate(outcomes, 5) ?? 0;
  const color = computeColorStats(own.map((r) => ({ team: r.team, match: { result: r.result } })));

  const seasonYears = [...new Set((yearly ?? []).map((y: any) => y.year))];
  const currentYear = seasonYears.length > 0 ? Math.max(...seasonYears) : getCurrentYear();
  const ownCurrentYear = own.filter((r) => getYearFromDate(r.date) === currentYear);

  const ownMatchIds = own.map((r) => r.match_id);
  const [{ count: activeCount }, { data: coRows }, { count: seasonTotal }] = await Promise.all([
    supabase.from("players").select("id", { count: "exact", head: true }).eq("is_guest", false),
    ownMatchIds.length > 0
      ? supabase.from("match_players").select("match_id, player_id, team").neq("player_id", playerId).in("match_id", ownMatchIds)
      : Promise.resolve({ data: [] as { match_id: string; player_id: string; team: string }[], count: null } as any),
    supabase.from("matches").select("id", { count: "exact", head: true }).gte("date", `${currentYear}-01-01`).lte("date", `${currentYear}-12-31`),
  ]);

  const coMapped = (coRows ?? []).map((c: { match_id: string; player_id: string; team: string }) => ({
    match_id: c.match_id,
    player_id: c.player_id,
    team: c.team,
  }));

  const duoPartnerId = computeBestDuoPartner(playerId, own, coMapped);
  const { data: duoPartnerRow } = duoPartnerId
    ? await supabase.from("players").select("nickname").eq("id", duoPartnerId).maybeSingle()
    : { data: null };

  const badges = computePlayerBadges({
    matchesPlayed: stats?.matches_played ?? 0,
    wins: stats?.wins ?? 0,
    points: stats?.points ?? 0,
    longestWinStreak: longestWin,
    bestDuoWins: computeBestDuoWins(playerId, own, coMapped),
    bestDuoPartner: duoPartnerRow?.nickname ?? null,
    comebackStreak: computeComebackStreak(own),
    bestFieldWins: computeBestFieldWins(own),
    nemesisWins: computeNemesisWins(playerId, own, coMapped),
    clutchWinRate,
    ironMan: computeIronMan(ownCurrentYear, seasonTotal ?? 0),
    underdog: outcomes.length >= 2 && outcomes[0] === "L" && outcomes[outcomes.length - 1] === "W",
    socialButterfly: computeSocialButterfly(coMapped, activeCount ?? 0),
    totalClubSeasons: seasonYears.length || 1,
    playedSeasons: (yearly ?? []).filter((y: any) => y.matches_played >= 3).length || 1,
    lightWins: color.light.wins,
    darkWins: color.dark.wins,
  });

  return { badges, nickname: p.nickname };
}

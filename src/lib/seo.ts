export const SITE_NAME = "SGSC";
export const SITE_URL = "https://sgsc.vercel.app";
export const DEFAULT_OG_IMAGE = "/images/og-default.jpg";
export const DEFAULT_DESCRIPTION =
  "Resultados, estadísticas y ranking del grupo Solo Gente Súper Comprometida.";

const PAGE_DESCRIPTIONS: Record<string, string> = {
  "/": "Sitio oficial de SGSC: último resultado, líderes de la temporada, ranking, historial y estadísticas del fútbol amateur.",
  "/ranking":
    "Tabla de clasificación de SGSC con puntos, partidos, victorias, efectividad y forma de cada jugador, por temporada o histórico.",
  "/players":
    "Plantel de SGSC: conocé a cada jugador y entrá a su ficha con estadísticas, efectividad y rendimiento.",
  "/matches":
    "Historial de partidos de SGSC con resultados, fechas, sedes, equipos y filtros por temporada.",
  "/calendar":
    "Calendario de partidos de SGSC: actividad del club a lo largo del año, con resultados por fecha.",
  "/fields":
    "Sedes y canchas donde juega SGSC, con ciudad, actividad y estadísticas de cada predio.",
  "/teams":
    "Historial de equipos Claro y Oscuro en SGSC: desempeño, lealtad y resultados a lo largo de las temporadas.",
  "/teams-builder":
    "Armador de equipos de SGSC: elegí convocados y generá formaciones equilibradas según el rendimiento histórico.",
  "/versus":
    "Compará cara a cara a dos jugadores de SGSC: historial directo, empates y estadísticas compartidas.",
  "/badges":
    "Medallas y reconocimientos de SGSC: insignias por constancia, rachas, fidelidad y logros del plantel.",
  "/badges/search":
    "Buscá las medallas de un jugador de SGSC y revisá qué logros ya desbloqueó.",
  "/hall-of-fame":
    "Salón de la Fama de SGSC: campeones, récords históricos y leyendas del club.",
  "/awards":
    "Premios de la temporada en SGSC: reconocimientos a los mejores rendimientos del año.",
  "/login":
    "Acceso al panel de administración de SGSC. Área privada para personal autorizado.",
  "/admin":
    "Panel de administración de SGSC para gestionar partidos, jugadores y sedes.",
};

export function normalizePathname(pathname: string): string {
  if (!pathname) return "/";
  const trimmed = pathname.replace(/\/+$/, "");
  return trimmed === "" ? "/" : trimmed;
}

export function isPrivatePath(pathname: string): boolean {
  const path = normalizePathname(pathname);
  return path === "/login" || path === "/admin" || path.startsWith("/admin/");
}

export function shouldNoIndex(pathname: string): boolean {
  return isPrivatePath(pathname);
}

export function getPageDescription(pathname: string): string {
  const path = normalizePathname(pathname);

  if (PAGE_DESCRIPTIONS[path]) {
    return PAGE_DESCRIPTIONS[path];
  }

  if (path.startsWith("/admin/")) {
    return "Sección privada del panel de administración de SGSC.";
  }

  const playerBadges = path.match(/^\/players\/[^/]+\/badges$/);
  if (playerBadges) {
    return "Medallas y logros desbloqueados por el jugador en SGSC.";
  }

  const playerProfile = path.match(/^\/players\/[^/]+$/);
  if (playerProfile) {
    return "Ficha técnica, estadísticas y rendimiento del jugador en SGSC.";
  }

  return DEFAULT_DESCRIPTION;
}

export function playerProfileDescription(player: {
  nickname: string;
  points: number;
  matches_played: number;
  wins: number;
  win_pct: number;
}): string {
  return `${player.nickname} — ${player.points} puntos, ${player.matches_played} partidos, ${player.wins} victorias. Efectividad: ${player.win_pct}%.`;
}

export function playerBadgesDescription(nickname: string, badgeCount?: number): string {
  if (typeof badgeCount === "number") {
    return `Medallas de ${nickname} en SGSC: ${badgeCount} logro${badgeCount === 1 ? "" : "s"} desbloqueado${badgeCount === 1 ? "" : "s"} en el club.`;
  }
  return `Medallas y logros de ${nickname} en Solo Gente Súper Comprometida F.C.`;
}

export function canonicalUrl(pathname: string, site: URL | string | undefined, fallbackOrigin: string): URL {
  const base = site ? String(site) : fallbackOrigin;
  return new URL(normalizePathname(pathname), base);
}

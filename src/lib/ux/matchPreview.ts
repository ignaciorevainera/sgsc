import { formatDate } from "@/lib/utils/dateUtils";

export interface MatchPreviewInput {
  date: string;
  fieldName: string;
  result: "light" | "dark" | "draw" | string;
  lightPlayers: string[];
  darkPlayers: string[];
}

export interface MatchPreviewViewModel {
  formattedDate: string;
  fieldName: string;
  resultBadge: {
    label: string;
    className: string;
  };
  lightTeam: {
    players: string[];
    isWinner: boolean;
    borderClass: string;
  };
  darkTeam: {
    players: string[];
    isWinner: boolean;
    borderClass: string;
  };
}

export function buildMatchPreview(input: MatchPreviewInput): MatchPreviewViewModel {
  const isLightWinner = input.result === "light";
  const isDarkWinner = input.result === "dark";
  const isDraw = input.result === "draw";

  let badgeLabel = "Empate";
  let badgeClass = "border-2 border-yellow-400 bg-yellow-100 text-yellow-700";

  if (isLightWinner) {
    badgeLabel = "Ganó Equipo Claro";
    badgeClass = "border-2 border-slate-300 bg-slate-100 text-slate-700";
  } else if (isDarkWinner) {
    badgeLabel = "Ganó Equipo Oscuro";
    badgeClass = "border-2 border-slate-700 bg-slate-800 text-slate-100";
  }

  return {
    formattedDate: input.date ? formatDate(input.date, "short") : "--/--/----",
    fieldName: input.fieldName || "---",
    resultBadge: {
      label: badgeLabel,
      className: `badge badge-lg w-full rounded-xl py-4 text-sm font-bold uppercase tracking-wide ${badgeClass}`,
    },
    lightTeam: {
      players: input.lightPlayers,
      isWinner: isLightWinner,
      borderClass: isDraw ? "border-yellow-400" : "border-slate-300",
    },
    darkTeam: {
      players: input.darkPlayers,
      isWinner: isDarkWinner,
      borderClass: isDraw ? "border-yellow-400" : "border-slate-700",
    },
  };
}

export interface MatchPreviewDOMElements {
  previewDate: HTMLElement | null;
  previewField: HTMLElement | null;
  badge: HTMLElement | null;
  lightTeam: HTMLElement | null;
  darkTeam: HTMLElement | null;
  listLight: HTMLElement | null;
  listDark: HTMLElement | null;
}

export function updateMatchPreviewDOM(
  elements: MatchPreviewDOMElements,
  model: MatchPreviewViewModel
): void {
  if (elements.previewDate) elements.previewDate.innerText = model.formattedDate;
  if (elements.previewField) elements.previewField.innerText = model.fieldName;

  if (elements.badge) {
    elements.badge.className = model.resultBadge.className;
    elements.badge.innerText = model.resultBadge.label;
  }

  if (elements.lightTeam) {
    elements.lightTeam.classList.remove(
      "ring-2",
      "ring-emerald-400",
      "ring-offset-2",
      "border-yellow-400",
      "border-slate-300"
    );
    elements.lightTeam.classList.add(model.lightTeam.borderClass);
    if (model.lightTeam.isWinner) {
      elements.lightTeam.classList.add("ring-2", "ring-emerald-400", "ring-offset-2");
    }
  }

  if (elements.darkTeam) {
    elements.darkTeam.classList.remove(
      "ring-2",
      "ring-emerald-400",
      "ring-offset-2",
      "border-yellow-400",
      "border-slate-700"
    );
    elements.darkTeam.classList.add(model.darkTeam.borderClass);
    if (model.darkTeam.isWinner) {
      elements.darkTeam.classList.add("ring-2", "ring-emerald-400", "ring-offset-2");
    }
  }

  if (elements.listLight) {
    elements.listLight.replaceChildren();
    model.lightTeam.players.forEach((playerName) => {
      const badge = document.createElement("span");
      badge.className =
        "badge badge-sm h-fit rounded-lg border border-slate-300 bg-slate-200 py-1 font-medium text-slate-800";
      badge.textContent = playerName;
      elements.listLight?.appendChild(badge);
    });
  }

  if (elements.listDark) {
    elements.listDark.replaceChildren();
    model.darkTeam.players.forEach((playerName) => {
      const badge = document.createElement("span");
      badge.className =
        "badge badge-sm h-fit rounded-lg border border-slate-600 bg-slate-700 py-1 font-medium text-slate-100";
      badge.textContent = playerName;
      elements.listDark?.appendChild(badge);
    });
  }
}

import { balanceTeams, type Player, type Team } from "@/lib/utils/teamBalancer";

export function initTeamsBuilder(): void {
  const playersScript = document.getElementById("players-data");
  const playersData: Player[] = JSON.parse(playersScript?.textContent || "[]");
  const playerMap = new Map<string, Player>(playersData.map((p) => [String(p.id), p]));

  const selectedIds = new Set<string>();
  let guestCount = 0;
  let validationTimer: ReturnType<typeof setTimeout> | undefined;
  let whatsappText = "";

  const cards = document.querySelectorAll<HTMLElement>(".player-card");
  const counterBadge = document.getElementById("counter-badge");
  const totalCounterBadge = document.getElementById("total-counter-badge");
  const totalCounter = document.getElementById("total-counter");
  const guestDisplay = document.getElementById("guest-counter-display");
  const actionBar = document.getElementById("action-bar");
  const resetBtn = document.getElementById("reset-btn") as HTMLButtonElement | null;
  const generateBtn = document.getElementById("generate-btn") as HTMLButtonElement | null;
  const teamsResult = document.getElementById("teams-result");
  const teamsContainer = document.getElementById("teams-container");
  const copyBtn = document.getElementById("copy-btn");

  function toggleSelection(card: HTMLElement): void {
    const id = String(card.dataset.id);

    if ("vibrate" in navigator && typeof navigator.vibrate === "function") {
      navigator.vibrate(10);
    }

    if (selectedIds.has(id)) {
      selectedIds.delete(id);
      delete card.dataset.selected;
      card.setAttribute("aria-checked", "false");
    } else {
      selectedIds.add(id);
      card.dataset.selected = "";
      card.setAttribute("aria-checked", "true");
    }

    updateUI();
  }

  cards.forEach((card) => {
    card.addEventListener("click", () => toggleSelection(card));
    card.addEventListener("keydown", (e: KeyboardEvent) => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        toggleSelection(card);
      }
    });
  });

  document.getElementById("guest-plus")?.addEventListener("click", () => {
    guestCount++;
    updateUI();
  });

  document.getElementById("guest-minus")?.addEventListener("click", () => {
    if (guestCount > 0) {
      guestCount--;
      updateUI();
    }
  });

  if (resetBtn) {
    resetBtn.addEventListener("click", () => {
      selectedIds.clear();
      guestCount = 0;
      cards.forEach((c) => {
        delete c.dataset.selected;
        c.setAttribute("aria-checked", "false");
      });
      if (teamsResult) {
        teamsResult.classList.add("hidden");
      }
      updateUI();
    });
  }

  function updateUI(): void {
    const selectedCount = selectedIds.size;
    const total = selectedCount + guestCount;
    const minPlayers = parseInt(actionBar?.dataset.minPlayers || "10", 10);

    if (counterBadge) {
      counterBadge.textContent = String(total);
      counterBadge.classList.add("scale-110");
      setTimeout(() => counterBadge.classList.remove("scale-110"), 150);

      if (total >= minPlayers) {
        counterBadge.classList.remove("bg-base-300", "text-base-content");
        counterBadge.classList.add("bg-primary", "text-primary-content");
      } else {
        counterBadge.classList.remove("bg-primary", "text-primary-content");
        counterBadge.classList.add("bg-base-300", "text-base-content");
      }
    }

    if (guestDisplay) guestDisplay.textContent = String(guestCount);
    if (totalCounter) totalCounter.textContent = String(total);

    if (totalCounterBadge) {
      totalCounterBadge.textContent = String(total);
      if (total >= minPlayers) {
        totalCounterBadge.classList.remove("bg-base-300", "text-base-content");
        totalCounterBadge.classList.add("bg-primary", "text-primary-content");
      } else {
        totalCounterBadge.classList.remove("bg-primary", "text-primary-content");
        totalCounterBadge.classList.add("bg-base-300", "text-base-content");
      }
    }

    if (generateBtn) {
      generateBtn.disabled = total < minPlayers;
    }

    if (resetBtn) {
      if (total > 0) {
        resetBtn.classList.remove("btn-disabled");
      } else {
        resetBtn.classList.add("btn-disabled");
      }
    }
  }

  function showValidationMessage(message: string): void {
    if (validationTimer) {
      clearTimeout(validationTimer);
    }
    const banner = document.getElementById("validation-banner");
    if (banner) {
      banner.textContent = message;
      banner.classList.remove("hidden");
    }
    let toast = document.getElementById("builder-toast");
    if (!toast) {
      toast = document.createElement("div");
      toast.id = "builder-toast";
      toast.className = "toast toast-bottom toast-center fixed z-50 mb-16 pointer-events-none";
      document.body.appendChild(toast);
    }

    const alertBox = document.createElement("div");
    alertBox.setAttribute("role", "alert");
    alertBox.className = "alert alert-warning pointer-events-auto rounded-xl shadow-lg text-xs font-bold sm:text-sm";
    const textSpan = document.createElement("span");
    textSpan.textContent = message;
    alertBox.appendChild(textSpan);

    toast.textContent = "";
    toast.appendChild(alertBox);

    validationTimer = setTimeout(() => {
      if (banner) banner.classList.add("hidden");
      if (toast) toast.textContent = "";
    }, 4000);
  }

  function renderResult(t1: Team, t2: Team): void {
    if (!teamsContainer) return;

    const avg1 = t1.players.length ? Math.round(t1.sum / t1.players.length) : 0;
    const avg2 = t2.players.length ? Math.round(t2.sum / t2.players.length) : 0;
    const diff = Math.abs(avg1 - avg2);

    const diffEl = document.getElementById("diff-display");
    if (diffEl) {
      diffEl.textContent = `${diff}%`;
      diffEl.className = `text-lg font-black ${diff < 5 ? "text-success" : diff < 10 ? "text-warning" : "text-error"}`;
    }

    const el = (
      tag: string,
      className?: string | null,
      text?: string | null,
      children: (Node | null | undefined)[] = [],
    ): HTMLElement => {
      const e = document.createElement(tag);
      if (className) e.className = className;
      if (text) e.textContent = text;
      children.forEach((c) => {
        if (c) e.appendChild(c);
      });
      return e;
    };

    const getTeamClasses = (type: "light" | "dark") => {
      if (type === "light") {
        return {
          container: "bg-slate-50 border-slate-200",
          header: "bg-slate-100 border-b border-slate-200",
          headerText: "text-slate-700",
          item: "bg-white border-slate-100 text-slate-700",
          avg: "bg-slate-200 text-slate-600",
        };
      }
      return {
        container: "bg-slate-800 border-slate-700",
        header: "bg-slate-900 border-b border-slate-700",
        headerText: "text-slate-100",
        item: "bg-slate-700 border-slate-600 text-slate-200",
        avg: "bg-slate-600 text-slate-300",
      };
    };

    const createTeamNode = (team: Team, avg: number) => {
      const s = getTeamClasses(team.type);
      const isLight = team.type === "light";

      const svgNS = "http://www.w3.org/2000/svg";
      const svg = document.createElementNS(svgNS, "svg");
      svg.setAttribute("class", `size-5 ${isLight ? "text-amber-500" : "text-slate-400"}`);
      svg.setAttribute("viewBox", "0 0 24 24");
      svg.setAttribute("fill", "currentColor");
      const path = document.createElementNS(svgNS, "path");
      path.setAttribute(
        "d",
        isLight
          ? "M12 7c-2.76 0-5 2.24-5 5s2.24 5 5 5 5-2.24 5-5-2.24-5-5-5zM2 13h2c.55 0 1-.45 1-1s-.45-1-1-1H2c-.55 0-1 .45-1 1s.45 1 1 1zm18 0h2c.55 0 1-.45 1-1s-.45-1-1-1h-2c-.55 0-1 .45-1 1s.45 1 1 1zM11 2v2c0 .55.45 1 1 1s1-.45 1-1V2c0-.55-.45-1-1-1s-1 .45-1 1zm0 18v2c0 .55.45 1 1 1s1-.45 1-1v-2c0-.55-.45-1-1-1s-1 .45-1 1zM5.99 4.58a.996.996 0 0 0-1.41 0 .996.996 0 0 0 0 1.41l1.06 1.06c.39.39 1.03.39 1.41 0s.39-1.03 0-1.41L5.99 4.58zm12.37 12.37a.996.996 0 0 0-1.41 0 .996.996 0 0 0 0 1.41l1.06 1.06c.39.39 1.03.39 1.41 0a.996.996 0 0 0 0-1.41l-1.06-1.06zm1.06-10.96a.996.996 0 0 0 0-1.41.996.996 0 0 0-1.41 0l-1.06 1.06c-.39.39-.39 1.03 0 1.41s1.03.39 1.41 0l1.06-1.06zM7.05 18.36a.996.996 0 0 0 0-1.41.996.996 0 0 0-1.41 0l-1.06 1.06c-.39.39-.39 1.03 0 1.41s1.03.39 1.41 0l1.06-1.06z"
          : "M12 3a9 9 0 1 0 9 9c0-.46-.04-.92-.1-1.36a5.389 5.389 0 0 1-4.4 2.26 5.403 5.403 0 0 1-3.14-9.8c-.44-.06-.9-.1-1.36-.1z",
      );
      svg.appendChild(path);

      const headerDiv = el(
        "div",
        `${s.header} ${s.headerText} flex items-center justify-between p-3 sm:p-4`,
        null,
        [
          el("div", "flex items-center gap-2", null, [
            svg,
            el("span", "text-sm font-black uppercase tracking-wider", team.name),
          ]),
          el("span", `${s.avg} rounded-lg px-2 py-1 text-xs font-bold uppercase tracking-wider`, `${avg}% AVG`),
        ],
      );

      const ul = el(
        "ul",
        "flex-1 space-y-1 p-2",
        null,
        team.players.map((p) => {
          const avatarChar = p.isAnonymous ? "?" : p.name.charAt(0);
          const ringClasses = isLight ? "ring-slate-200 ring-offset-white" : "ring-slate-600 ring-offset-slate-700";
          const avatarInner = el(
            "div",
            `bg-neutral text-neutral-content flex w-8 items-center justify-center rounded-full text-xs font-black ring-2 ${ringClasses} ring-offset-1`,
            avatarChar,
          );
          const avatarDiv = el("div", "avatar placeholder", null, [avatarInner]);

          const nameSpan = el(
            "span",
            `flex-1 text-xs font-bold uppercase tracking-wide ${p.isGuest ? "italic opacity-70" : ""}`,
            p.name,
          );
          const guestBadge = p.isGuest
            ? el("span", "badge badge-warning badge-xs text-xs font-bold", "INV")
            : null;

          return el("li", `${s.item} flex items-center gap-3 rounded-lg border p-2`, null, [
            avatarDiv,
            nameSpan,
            guestBadge,
          ]);
        }),
      );

      return el("div", `${s.container} flex flex-col overflow-hidden rounded-xl border shadow-md`, null, [
        headerDiv,
        ul,
      ]);
    };

    teamsContainer.textContent = "";
    teamsContainer.appendChild(el("div", "contents", null, [createTeamNode(t1, avg1)]));
    teamsContainer.appendChild(
      el("div", "flex items-center justify-center md:hidden", null, [
        el(
          "div",
          "bg-base-100 border-base-200 rounded-full border px-3 py-1 text-xs font-black uppercase tracking-widest opacity-60 shadow-sm",
          "VS",
        ),
      ]),
    );
    teamsContainer.appendChild(el("div", "contents", null, [createTeamNode(t2, avg2)]));

    const pageUrl = window.location.href;
    whatsappText =
      `⚽ *PARTIDO ARMADO* ⚽\n\n` +
      `☀️ *CLARO (${avg1}%)*\n${t1.players.map((p) => `• ${p.name}`).join("\n")}\n\n` +
      `🌙 *OSCURO (${avg2}%)*\n${t2.players.map((p) => `• ${p.name}`).join("\n")}\n\n` +
      `⚖️ _Diferencia: ${diff}%_\n` +
      `Link: ${pageUrl}\n` +
      `📲 Generado con SGSC App`;

    (window as unknown as { whatsappText?: string }).whatsappText = whatsappText;
  }

  if (generateBtn) {
    generateBtn.addEventListener("click", () => {
      const total = selectedIds.size + guestCount;
      const minPlayers = parseInt(actionBar?.dataset.minPlayers || "10", 10);

      if (total < minPlayers) {
        showValidationMessage(`¡Se necesitan al menos ${minPlayers} jugadores!`);
        return;
      }

      const pool: Player[] = Array.from(selectedIds)
        .map((id) => playerMap.get(id))
        .filter((p): p is Player => p !== undefined);

      for (let i = 1; i <= guestCount; i++) {
        pool.push({
          id: `guest-${i}`,
          name: `Invitado ${i}`,
          rating: 50,
          isGuest: true,
          isAnonymous: true,
        });
      }

      const [teamA, teamB] = balanceTeams(pool);

      renderResult(teamA, teamB);

      if (teamsResult) {
        teamsResult.classList.remove("hidden");
        teamsResult.scrollIntoView({ behavior: "smooth", block: "start" });
      }
    });
  }

  if (copyBtn) {
    copyBtn.addEventListener("click", async () => {
      const textToCopy = whatsappText || (window as unknown as { whatsappText?: string }).whatsappText;
      if (!textToCopy) return;

      try {
        await navigator.clipboard.writeText(textToCopy);

        const originalLabel = copyBtn.textContent || "Copiar";
        copyBtn.textContent = "✓ ¡Copiado!";
        copyBtn.classList.replace("btn-success", "btn-neutral");

        setTimeout(() => {
          copyBtn.textContent = originalLabel;
          copyBtn.classList.replace("btn-neutral", "btn-success");
        }, 2000);
      } catch (err) {
        console.error("Error al copiar:", err);
      }
    });
  }
}

import { describe, it, expect } from "vitest";
import { splitMatchTeams } from "@/lib/utils/matchPlayerList";

describe("splitMatchTeams (DUP-09)", () => {
  it("splits match players into light and dark teams sorted alphabetically by nickname", () => {
    const matchPlayers = [
      { team: "dark", players: { nickname: "Beto" } },
      { team: "light", players: { nickname: "Carlos" } },
      { team: "dark", players: { nickname: "Andres" } },
      { team: "light", players: { nickname: "Alejandro" } },
    ];

    const { lightTeam, darkTeam } = splitMatchTeams(matchPlayers);

    expect(lightTeam.map((p) => p.players?.nickname)).toEqual(["Alejandro", "Carlos"]);
    expect(darkTeam.map((p) => p.players?.nickname)).toEqual(["Andres", "Beto"]);
  });

  it("handles null or undefined input gracefully", () => {
    expect(splitMatchTeams(null)).toEqual({ lightTeam: [], darkTeam: [] });
    expect(splitMatchTeams(undefined)).toEqual({ lightTeam: [], darkTeam: [] });
  });

  it("handles players missing nicknames gracefully", () => {
    const matchPlayers = [
      { team: "light", players: null },
      { team: "light", players: { nickname: "Berni" } },
    ];
    const { lightTeam } = splitMatchTeams(matchPlayers);
    expect(lightTeam).toHaveLength(2);
  });
});

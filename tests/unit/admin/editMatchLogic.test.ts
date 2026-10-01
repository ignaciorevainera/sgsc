import { describe, it, expect } from "vitest";

function buildUpdateMatchPayload(params: {
  id: string;
  date: string;
  selectedFieldId: string;
  result: string;
  lightPlayers: string[];
  darkPlayers: string[];
  videoUrl?: string | null;
  resolvePlayerId: (key: string) => string;
}) {
  const lightPlayerIds = params.lightPlayers.map((key) => String(params.resolvePlayerId(key)));
  const darkPlayerIds = params.darkPlayers.map((key) => String(params.resolvePlayerId(key)));

  return {
    p_match_id: params.id,
    p_date: params.date,
    p_field_id: params.selectedFieldId,
    p_result: params.result,
    p_light_players: lightPlayerIds,
    p_dark_players: darkPlayerIds,
    p_video_url: params.videoUrl || null,
  };
}

describe("editMatchLogic", () => {
  it("maps light and dark player keys to UUID strings using resolver", () => {
    const playerMap = new Map([
      ["player_1", "uuid-1"],
      ["player_2", "uuid-2"],
      ["player_3", "uuid-3"],
    ]);
    const resolvePlayerId = (key: string) => {
      const val = playerMap.get(key);
      if (!val) throw new Error("No se pudo resolver un jugador seleccionado.");
      return val;
    };

    const payload = buildUpdateMatchPayload({
      id: "match-uuid-123",
      date: "2026-10-01",
      selectedFieldId: "field-uuid-456",
      result: "light_win",
      lightPlayers: ["player_1"],
      darkPlayers: ["player_2", "player_3"],
      videoUrl: "https://youtube.com/watch?v=abc",
      resolvePlayerId,
    });

    expect(payload).toEqual({
      p_match_id: "match-uuid-123",
      p_date: "2026-10-01",
      p_field_id: "field-uuid-456",
      p_result: "light_win",
      p_light_players: ["uuid-1"],
      p_dark_players: ["uuid-2", "uuid-3"],
      p_video_url: "https://youtube.com/watch?v=abc",
    });
  });

  it("handles null or empty video url correctly", () => {
    const payload = buildUpdateMatchPayload({
      id: "match-uuid-123",
      date: "2026-10-01",
      selectedFieldId: "field-uuid-456",
      result: "draw",
      lightPlayers: [],
      darkPlayers: [],
      videoUrl: "",
      resolvePlayerId: (k) => k,
    });

    expect(payload.p_video_url).toBeNull();
  });

  it("throws when resolvePlayerId fails", () => {
    const resolvePlayerId = (_key: string) => {
      throw new Error("No se pudo resolver un jugador seleccionado.");
    };

    expect(() =>
      buildUpdateMatchPayload({
        id: "match-uuid-123",
        date: "2026-10-01",
        selectedFieldId: "field-uuid-456",
        result: "draw",
        lightPlayers: ["non_existent"],
        darkPlayers: [],
        resolvePlayerId,
      })
    ).toThrow("No se pudo resolver un jugador seleccionado.");
  });
});

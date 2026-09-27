import { describe, it, expect, vi } from "vitest";
import { fetchPlayerBadgeData } from "../../../../src/lib/gamification/badges";

describe("fetchPlayerBadgeData service", () => {
  it("returns null when player is not found", async () => {
    const mockSupabase: any = {
      from: vi.fn((table: string) => {
        if (table === "players") {
          return {
            select: vi.fn().mockReturnThis(),
            eq: vi.fn().mockReturnThis(),
            maybeSingle: vi.fn().mockResolvedValue({ data: null }),
          };
        }
        return {
          select: vi.fn().mockReturnThis(),
          eq: vi.fn().mockReturnThis(),
          maybeSingle: vi.fn().mockResolvedValue({ data: null }),
        };
      }),
    };

    const result = await fetchPlayerBadgeData(mockSupabase, "non-existent");
    expect(result).toBeNull();
  });

  it("orchestrates queries and returns computed badges and nickname", async () => {
    const mockSupabase: any = {
      from: vi.fn((table: string) => {
        const query: any = {
          select: vi.fn().mockReturnThis(),
          eq: vi.fn().mockReturnThis(),
          neq: vi.fn().mockReturnThis(),
          in: vi.fn().mockReturnThis(),
          gte: vi.fn().mockReturnThis(),
          lte: vi.fn().mockReturnThis(),
          maybeSingle: vi.fn(),
        };

        if (table === "players") {
          query.maybeSingle.mockResolvedValue({ data: { nickname: "TestPlayer" } });
          query.eq.mockImplementation((field: string) => {
            if (field === "is_guest") return Promise.resolve({ count: 10 });
            return query;
          });
        } else if (table === "view_player_stats_all_time") {
          query.maybeSingle.mockResolvedValue({ data: { matches_played: 10, wins: 6, points: 18 } });
        } else if (table === "view_player_stats_yearly") {
          query.eq.mockResolvedValue({ data: [{ year: 2025, matches_played: 10 }] });
        } else if (table === "match_players") {
          query.eq.mockResolvedValue({
            data: [
              { match_id: "m1", team: "light", match: { date: "2025-01-01", result: "light", field_id: null } },
            ],
          });
          query.in.mockResolvedValue({ data: [] });
        } else if (table === "matches") {
          query.lte.mockResolvedValue({ count: 12 });
        }

        return query;
      }),
    };

    const result = await fetchPlayerBadgeData(mockSupabase, "player-1");
    expect(result).not.toBeNull();
    expect(result?.nickname).toBe("TestPlayer");
    expect(result?.badges).toBeDefined();
    expect(result?.badges.earned).toBeInstanceOf(Array);
  });
});

import { describe, it, expect } from "vitest";
import {
  computeFieldDiffs,
  getActionMeta,
  getTableMeta,
  getEntityDisplay,
} from "@/lib/utils/auditDiff";

describe("auditDiff utilities (AUDIT-01)", () => {
  describe("computeFieldDiffs", () => {
    it("computes diffs accurately for changed fields", () => {
      const oldData = {
        nickname: "Nacho",
        is_active: true,
        preferred_foot: "right",
        birth_date: "1995-04-10",
      };
      const newData = {
        nickname: "Nacho R",
        is_active: false,
        preferred_foot: "left",
        birth_date: "1995-04-10",
      };
      const changedFields = ["nickname", "is_active", "preferred_foot"];

      const diffs = computeFieldDiffs(oldData, newData, changedFields);

      expect(diffs).toEqual([
        {
          field: "nickname",
          label: "Apodo",
          oldValue: "Nacho",
          newValue: "Nacho R",
        },
        {
          field: "is_active",
          label: "Estado",
          oldValue: "Sí",
          newValue: "No",
        },
        {
          field: "preferred_foot",
          label: "Pie Hábil",
          oldValue: "Derecho",
          newValue: "Zurdo",
        },
      ]);
    });

    it("formats null or empty values as '(vacío)'", () => {
      const oldData = { nickname: null };
      const newData = { nickname: "Leo" };

      const diffs = computeFieldDiffs(oldData, newData, ["nickname"]);

      expect(diffs).toEqual([
        {
          field: "nickname",
          label: "Apodo",
          oldValue: "(vacío)",
          newValue: "Leo",
        },
      ]);
    });

    it("formats match results properly", () => {
      const oldData = { result: "draw" };
      const newData = { result: "dark" };

      const diffs = computeFieldDiffs(oldData, newData, ["result"]);

      expect(diffs).toEqual([
        {
          field: "result",
          label: "Resultado",
          oldValue: "Empate",
          newValue: "Negro",
        },
      ]);
    });

    it("returns empty array when there are no changes or inputs are null", () => {
      expect(computeFieldDiffs(null, null, [])).toEqual([]);
      expect(computeFieldDiffs({ a: 1 }, { a: 1 }, [])).toEqual([]);
    });
  });

  describe("getActionMeta", () => {
    it("returns proper metadata for INSERT", () => {
      const meta = getActionMeta("INSERT");
      expect(meta.label).toBe("Creación");
      expect(meta.badgeClass).toContain("badge-success");
      expect(meta.icon).toBe("material-symbols:add-circle");
    });

    it("returns proper metadata for UPDATE", () => {
      const meta = getActionMeta("UPDATE");
      expect(meta.label).toBe("Edición");
      expect(meta.badgeClass).toContain("badge-warning");
      expect(meta.icon).toBe("material-symbols:edit");
    });

    it("returns proper metadata for DELETE", () => {
      const meta = getActionMeta("DELETE");
      expect(meta.label).toBe("Eliminación");
      expect(meta.badgeClass).toContain("badge-error");
      expect(meta.icon).toBe("material-symbols:delete");
    });
  });

  describe("getTableMeta", () => {
    it("returns metadata for players table", () => {
      const meta = getTableMeta("players");
      expect(meta.label).toBe("Jugadores");
      expect(meta.badgeClass).toContain("badge-primary");
      expect(meta.icon).toBe("material-symbols:person");
    });

    it("returns metadata for matches table", () => {
      const meta = getTableMeta("matches");
      expect(meta.label).toBe("Partidos");
      expect(meta.badgeClass).toContain("badge-secondary");
      expect(meta.icon).toBe("material-symbols:sports-soccer");
    });

    it("returns metadata for match_players table", () => {
      const meta = getTableMeta("match_players");
      expect(meta.label).toBe("Plantel");
      expect(meta.badgeClass).toContain("badge-accent");
      expect(meta.icon).toBe("material-symbols:group");
    });

    it("returns metadata for fields table", () => {
      const meta = getTableMeta("fields");
      expect(meta.label).toBe("Sedes");
      expect(meta.badgeClass).toContain("badge-neutral");
      expect(meta.icon).toBe("material-symbols:stadium");
    });
  });

  describe("getEntityDisplay", () => {
    it("formats player display name", () => {
      expect(
        getEntityDisplay("players", "123", { nickname: "El Diez" }),
      ).toBe("El Diez");
      expect(
        getEntityDisplay("players", "123", {
          first_name: "Lionel",
          last_name: "Messi",
        }),
      ).toBe("Lionel Messi");
      expect(getEntityDisplay("players", "123", null)).toBe("Jugador #123");
    });

    it("formats field display name", () => {
      expect(getEntityDisplay("fields", "123", { name: "La Canchita" })).toBe(
        "La Canchita",
      );
      expect(getEntityDisplay("fields", "123", null)).toBe("Sede #123");
    });

    it("formats match display name", () => {
      expect(
        getEntityDisplay("matches", "123", { date: "2026-10-04" }),
      ).toBe("Partido 04/10/2026");
      expect(getEntityDisplay("matches", "123", null)).toBe("Partido #123");
    });
  });
});

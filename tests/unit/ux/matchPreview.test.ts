import { describe, it, expect } from "vitest";
import {
  buildMatchPreview,
  updateMatchPreviewDOM,
  type MatchPreviewInput,
  type MatchPreviewDOMElements,
} from "@/lib/ux/matchPreview";

describe("matchPreview", () => {
  describe("buildMatchPreview", () => {
    it("should build correct view model when light team wins", () => {
      const input: MatchPreviewInput = {
        date: "2026-05-10T12:00:00Z",
        fieldName: "Cancha Central",
        result: "light",
        lightPlayers: ["Alice", "Bob"],
        darkPlayers: ["Charlie", "Dave"],
      };

      const model = buildMatchPreview(input);

      expect(model.fieldName).toBe("Cancha Central");
      expect(model.formattedDate).not.toBe("--/--/----");
      expect(model.resultBadge.label).toBe("Ganó Equipo Claro");
      expect(model.resultBadge.className).toContain("bg-slate-100");
      expect(model.resultBadge.className).toContain("text-slate-700");
      expect(model.lightTeam.isWinner).toBe(true);
      expect(model.lightTeam.borderClass).toBe("border-slate-300");
      expect(model.darkTeam.isWinner).toBe(false);
      expect(model.darkTeam.borderClass).toBe("border-slate-700");
      expect(model.lightTeam.players).toEqual(["Alice", "Bob"]);
      expect(model.darkTeam.players).toEqual(["Charlie", "Dave"]);
    });

    it("should build correct view model when dark team wins", () => {
      const input: MatchPreviewInput = {
        date: "2026-05-10T12:00:00Z",
        fieldName: "Cancha 2",
        result: "dark",
        lightPlayers: ["Alice"],
        darkPlayers: ["Charlie"],
      };

      const model = buildMatchPreview(input);

      expect(model.resultBadge.label).toBe("Ganó Equipo Oscuro");
      expect(model.resultBadge.className).toContain("bg-slate-800");
      expect(model.resultBadge.className).toContain("text-slate-100");
      expect(model.lightTeam.isWinner).toBe(false);
      expect(model.darkTeam.isWinner).toBe(true);
      expect(model.lightTeam.borderClass).toBe("border-slate-300");
      expect(model.darkTeam.borderClass).toBe("border-slate-700");
    });

    it("should build correct view model for draw", () => {
      const input: MatchPreviewInput = {
        date: "",
        fieldName: "",
        result: "draw",
        lightPlayers: [],
        darkPlayers: [],
      };

      const model = buildMatchPreview(input);

      expect(model.formattedDate).toBe("--/--/----");
      expect(model.fieldName).toBe("---");
      expect(model.resultBadge.label).toBe("Empate");
      expect(model.resultBadge.className).toContain("border-yellow-400");
      expect(model.lightTeam.isWinner).toBe(false);
      expect(model.darkTeam.isWinner).toBe(false);
      expect(model.lightTeam.borderClass).toBe("border-yellow-400");
      expect(model.darkTeam.borderClass).toBe("border-yellow-400");
    });
  });

  describe("updateMatchPreviewDOM", () => {
    function createMockElement() {
      const classSet = new Set<string>();
      const children: any[] = [];
      return {
        innerText: "",
        textContent: "",
        className: "",
        classList: {
          add: (...classes: string[]) => classes.forEach((c) => classSet.add(c)),
          remove: (...classes: string[]) => classes.forEach((c) => classSet.delete(c)),
          contains: (cls: string) => classSet.has(cls),
        },
        children,
        replaceChildren: () => {
          children.length = 0;
        },
        appendChild: (child: any) => {
          children.push(child);
          return child;
        },
      } as unknown as HTMLElement;
    }

    it("should update DOM nodes with model values", () => {
      const previewDate = createMockElement();
      const previewField = createMockElement();
      const badge = createMockElement();
      const lightTeam = createMockElement();
      const darkTeam = createMockElement();
      const listLight = createMockElement();
      const listDark = createMockElement();

      // Setup initial classes
      lightTeam.classList.add("ring-2", "ring-emerald-400", "ring-offset-2", "border-yellow-400");
      darkTeam.classList.add("ring-2", "ring-emerald-400", "ring-offset-2", "border-yellow-400");

      const elements: MatchPreviewDOMElements = {
        previewDate,
        previewField,
        badge,
        lightTeam,
        darkTeam,
        listLight,
        listDark,
      };

      const input: MatchPreviewInput = {
        date: "2026-05-10T12:00:00Z",
        fieldName: "Estadio Norte",
        result: "light",
        lightPlayers: ["Player1", "Player2"],
        darkPlayers: ["Player3"],
      };

      const originalCreateElement = (globalThis as any).document?.createElement;
      (globalThis as any).document = {
        createElement: () => createMockElement(),
      };

      try {
        const model = buildMatchPreview(input);
        updateMatchPreviewDOM(elements, model);

        expect(previewDate.innerText).toBe(model.formattedDate);
        expect(previewField.innerText).toBe("Estadio Norte");
        expect(badge.innerText).toBe("Ganó Equipo Claro");
        expect(badge.className).toBe(model.resultBadge.className);

        expect(lightTeam.classList.contains("ring-2")).toBe(true);
        expect(lightTeam.classList.contains("border-slate-300")).toBe(true);
        expect(lightTeam.classList.contains("border-yellow-400")).toBe(false);

        expect(darkTeam.classList.contains("ring-2")).toBe(false);
        expect(darkTeam.classList.contains("border-slate-700")).toBe(true);

        expect((listLight as any).children.length).toBe(2);
        expect((listLight as any).children[0].textContent).toBe("Player1");
        expect((listLight as any).children[1].textContent).toBe("Player2");

        expect((listDark as any).children.length).toBe(1);
        expect((listDark as any).children[0].textContent).toBe("Player3");
      } finally {
        if (originalCreateElement) {
          (globalThis as any).document.createElement = originalCreateElement;
        } else {
          delete (globalThis as any).document;
        }
      }
    });

    it("should handle null elements gracefully", () => {
      const elements: MatchPreviewDOMElements = {
        previewDate: null,
        previewField: null,
        badge: null,
        lightTeam: null,
        darkTeam: null,
        listLight: null,
        listDark: null,
      };

      const model = buildMatchPreview({
        date: "2026-05-10T12:00:00Z",
        fieldName: "Cancha",
        result: "draw",
        lightPlayers: [],
        darkPlayers: [],
      });

      expect(() => updateMatchPreviewDOM(elements, model)).not.toThrow();
    });
  });
});

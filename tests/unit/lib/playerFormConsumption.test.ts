import { describe, it, expect } from "vitest";
import {
  extractPlayerFormValues,
  validatePlayerForm,
} from "../../../src/lib/utils/playerForm";

describe("Player Form Unified Helpers (DUP-04)", () => {
  it("extractPlayerFormValues cleanly extracts all form attributes", () => {
    const formData = new FormData();
    formData.set("nickname", "  Pelusa ");
    formData.set("first_name", " Diego ");
    formData.set("last_name", " Maradona ");
    formData.set("birth_date", "1960-10-30");
    formData.set("preferred_foot", "left");
    formData.set("is_guest", "on");

    const values = extractPlayerFormValues(formData);

    expect(values).toEqual({
      nickname: "Pelusa",
      first_name: "Diego",
      last_name: "Maradona",
      birth_date: "1960-10-30",
      preferred_foot: "left",
      is_guest: true,
    });
  });

  it("validatePlayerForm returns success and cleaned payload on valid input", () => {
    const formData = new FormData();
    formData.set("nickname", "Messi");
    formData.set("preferred_foot", "left");

    const result = validatePlayerForm(formData);

    expect(result.success).toBe(true);
    expect(result.data).toBeDefined();
    expect(result.data?.nickname).toBe("Messi");
    expect(result.data?.preferred_foot).toBe("left");
    expect(result.data?.is_guest).toBe(false);
  });

  it("validatePlayerForm returns field errors and error message on invalid input", () => {
    const formData = new FormData();
    formData.set("nickname", "M");

    const result = validatePlayerForm(formData);

    expect(result.success).toBe(false);
    expect(result.fieldErrors).toBeDefined();
    expect(result.fieldErrors?.nickname).toMatch(/al menos 2 caracteres/i);
    expect(result.errorMessage).toBeDefined();
  });
});

import { describe, it, expect } from "vitest";
import {
  extractFieldFormValues,
  validateFieldForm,
  parseFieldFormData,
} from "@/lib/utils/fieldForm";

describe("fieldForm utility", () => {
  it("extracts raw form values correctly with whitespace trimmed", () => {
    const formData = new FormData();
    formData.append("name", "  Cancha Central  ");
    formData.append("city", "  Buenos Aires  ");
    formData.append("address", "  Av. Corrientes 1234  ");
    formData.append("surface", "sintetico");
    formData.append("phone", "  +54 9 11 1234 5678  ");
    formData.append("google_maps_url", "  https://maps.app.goo.gl/xyz  ");

    const raw = extractFieldFormValues(formData);
    expect(raw).toEqual({
      name: "Cancha Central",
      city: "Buenos Aires",
      address: "Av. Corrientes 1234",
      surface: "sintetico",
      phone: "+54 9 11 1234 5678",
      google_maps_url: "https://maps.app.goo.gl/xyz",
    });
  });

  it("fails validation when name or city is missing or empty", () => {
    const formData = new FormData();
    formData.append("name", "   ");
    formData.append("city", "");

    const result = validateFieldForm(formData);
    expect(result.success).toBe(false);
    expect(result.fieldErrors?.name).toBeDefined();
    expect(result.fieldErrors?.city).toBeDefined();
  });

  it("validates allowed surfaces and rejects invalid ones", () => {
    const formDataValid = new FormData();
    formDataValid.append("name", "El Templo");
    formDataValid.append("city", "CABA");
    formDataValid.append("surface", "cesped_natural");

    const resValid = validateFieldForm(formDataValid);
    expect(resValid.success).toBe(true);
    expect(resValid.data?.surface).toBe("cesped_natural");

    const formDataInvalid = new FormData();
    formDataInvalid.append("name", "El Templo");
    formDataInvalid.append("city", "CABA");
    formDataInvalid.append("surface", "arena_playa");

    const resInvalid = validateFieldForm(formDataInvalid);
    expect(resInvalid.success).toBe(false);
    expect(resInvalid.fieldErrors?.surface).toBeDefined();
  });

  it("validates google_maps_url format when present, allows empty as null", () => {
    const formDataEmptyUrl = new FormData();
    formDataEmptyUrl.append("name", "El Campito");
    formDataEmptyUrl.append("city", "Rosario");
    formDataEmptyUrl.append("google_maps_url", "");

    const resEmpty = validateFieldForm(formDataEmptyUrl);
    expect(resEmpty.success).toBe(true);
    expect(resEmpty.data?.google_maps_url).toBeNull();

    const formDataBadUrl = new FormData();
    formDataBadUrl.append("name", "El Campito");
    formDataBadUrl.append("city", "Rosario");
    formDataBadUrl.append("google_maps_url", "no-es-una-url-valida");

    const resBad = validateFieldForm(formDataBadUrl);
    expect(resBad.success).toBe(false);
    expect(resBad.fieldErrors?.google_maps_url).toBeDefined();
  });

  it("parses valid form data cleanly converting empty optional strings to null", () => {
    const formData = new FormData();
    formData.append("name", "Predio Norte");
    formData.append("city", "Córdoba");
    formData.append("address", "");
    formData.append("surface", "");
    formData.append("phone", "");
    formData.append("google_maps_url", "");

    const parsed = parseFieldFormData(formData);
    expect(parsed).toEqual({
      name: "Predio Norte",
      city: "Córdoba",
      address: null,
      surface: null,
      phone: null,
      google_maps_url: null,
    });
  });
});

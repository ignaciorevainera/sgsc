import {
  formDataToPlayerInput,
  playerSchema,
  toFieldErrors,
} from "../schemas/adminSchemas";

export type PreferredFoot = "right" | "left" | "both" | null;

export interface RawPlayerFormValues {
  nickname: string;
  first_name: string;
  last_name: string;
  birth_date: string;
  preferred_foot: PreferredFoot;
  is_guest: boolean;
}

export interface PlayerFormData {
  nickname: string;
  first_name: string | null;
  last_name: string | null;
  birth_date: string | null;
  preferred_foot: PreferredFoot;
  is_guest: boolean;
}

export interface PlayerValidationResult {
  success: boolean;
  data?: {
    nickname: string;
    first_name: string | null;
    last_name: string | null;
    birth_date: string | null;
    preferred_foot: PreferredFoot;
    is_guest: boolean;
  };
  fieldErrors?: Record<string, string>;
  errorMessage?: string;
}

export const extractPlayerFormValues = (formData: FormData): RawPlayerFormValues => {
  const rawFoot = formData.get("preferred_foot")?.toString().trim() ?? "";
  return {
    nickname: formData.get("nickname")?.toString().trim() ?? "",
    first_name: formData.get("first_name")?.toString().trim() ?? "",
    last_name: formData.get("last_name")?.toString().trim() ?? "",
    birth_date: formData.get("birth_date")?.toString().trim() ?? "",
    preferred_foot: rawFoot === "right" || rawFoot === "left" || rawFoot === "both" ? rawFoot : null,
    is_guest: formData.get("is_guest") === "on" || formData.get("is_guest") === "true",
  };
};

export const validatePlayerForm = (formData: FormData): PlayerValidationResult => {
  const parsed = playerSchema.safeParse(formDataToPlayerInput(formData));
  if (!parsed.success) {
    const fieldErrors = toFieldErrors(parsed.error);
    return {
      success: false,
      fieldErrors,
      errorMessage: fieldErrors._form || "Revisa los campos marcados en rojo.",
    };
  }

  const { name: _ignored, ...playerInput } = parsed.data;
  return {
    success: true,
    data: {
      nickname: playerInput.nickname,
      first_name: playerInput.first_name ?? null,
      last_name: playerInput.last_name ?? null,
      birth_date: playerInput.birth_date ?? null,
      preferred_foot: playerInput.preferred_foot ?? null,
      is_guest: playerInput.is_guest,
    },
  };
};

export const parsePlayerFormData = (formData: FormData): PlayerFormData => {
  const validation = validatePlayerForm(formData);
  if (!validation.success || !validation.data) {
    const firstField = validation.fieldErrors ? Object.values(validation.fieldErrors)[0] : undefined;
    throw new Error(firstField || validation.errorMessage || "Datos de jugador inválidos.");
  }
  return validation.data;
};

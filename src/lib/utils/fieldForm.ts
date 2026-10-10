import {
  fieldSchema,
  formDataToFieldInput,
  toFieldErrors,
  FIELD_SURFACES,
  type FieldSurface,
} from "../schemas/adminSchemas";

export { FIELD_SURFACES, type FieldSurface };

export interface RawFieldFormValues {
  name: string;
  city: string;
  address: string;
  surface: string;
  phone: string;
  google_maps_url: string;
}

export interface FieldFormData {
  name: string;
  city: string;
  address: string | null;
  surface: FieldSurface | null;
  phone: string | null;
  google_maps_url: string | null;
}

export interface FieldValidationResult {
  success: boolean;
  data?: FieldFormData;
  fieldErrors?: Record<string, string>;
  errorMessage?: string;
}

export const extractFieldFormValues = (formData: FormData): RawFieldFormValues => {
  return {
    name: formData.get("name")?.toString().trim() ?? "",
    city: formData.get("city")?.toString().trim() ?? "",
    address: formData.get("address")?.toString().trim() ?? "",
    surface: formData.get("surface")?.toString().trim() ?? "",
    phone: formData.get("phone")?.toString().trim() ?? "",
    google_maps_url: formData.get("google_maps_url")?.toString().trim() ?? "",
  };
};

export const validateFieldForm = (formData: FormData): FieldValidationResult => {
  const parsed = fieldSchema.safeParse(formDataToFieldInput(formData));
  if (!parsed.success) {
    const fieldErrors = toFieldErrors(parsed.error);
    return {
      success: false,
      fieldErrors,
      errorMessage: fieldErrors._form || "Revisa los campos marcados en rojo.",
    };
  }

  return {
    success: true,
    data: {
      name: parsed.data.name,
      city: parsed.data.city,
      address: parsed.data.address ?? null,
      surface: parsed.data.surface ?? null,
      phone: parsed.data.phone ?? null,
      google_maps_url: parsed.data.google_maps_url ?? null,
    },
  };
};

export const parseFieldFormData = (formData: FormData): FieldFormData => {
  const validation = validateFieldForm(formData);
  if (!validation.success || !validation.data) {
    const firstField = validation.fieldErrors ? Object.values(validation.fieldErrors)[0] : undefined;
    throw new Error(firstField || validation.errorMessage || "Datos de cancha inválidos.");
  }
  return validation.data;
};

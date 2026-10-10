import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/types/database.types";

export interface FieldDeletableCheckResult {
  canDelete: boolean;
  matchCount: number;
  reason?: string;
}

/**
 * Verifica si una cancha puede ser eliminada sin violar la integridad referencial.
 * Si tiene partidos asociados en la tabla `matches`, la eliminación debe ser bloqueada.
 */
export async function checkFieldDeletable(
  supabase: SupabaseClient<Database>,
  fieldId: string,
): Promise<FieldDeletableCheckResult> {
  const { count, error } = await supabase
    .from("matches")
    .select("id", { count: "exact", head: true })
    .eq("field_id", fieldId);

  if (error) {
    return {
      canDelete: false,
      matchCount: 0,
      reason: `Error al verificar integridad: ${error.message}`,
    };
  }

  const matchCount = count ?? 0;
  if (matchCount > 0) {
    return {
      canDelete: false,
      matchCount,
      reason: `No se puede eliminar la cancha porque tiene ${matchCount} partido${matchCount > 1 ? "s" : ""} asociado${matchCount > 1 ? "s" : ""}.`,
    };
  }

  return {
    canDelete: true,
    matchCount: 0,
  };
}

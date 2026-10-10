import type { Database } from "./database.types";

export type AuditLogEntry = Database["public"]["Tables"]["audit_logs"]["Row"];

export type AuditAction = "INSERT" | "UPDATE" | "DELETE";

export type AuditTable = "players" | "matches" | "match_players" | "fields";

export interface FieldDiff {
  field: string;
  label: string;
  oldValue: string;
  newValue: string;
}

export interface ActionMeta {
  label: string;
  badgeClass: string;
  icon: string;
}

export interface TableMeta {
  label: string;
  badgeClass: string;
  icon: string;
}

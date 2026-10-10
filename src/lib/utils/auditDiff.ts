import type { ActionMeta, TableMeta, FieldDiff } from "@/types/audit";

const FIELD_LABELS: Record<string, string> = {
  nickname: "Apodo",
  first_name: "Nombre",
  last_name: "Apellido",
  birth_date: "Fecha de Nacimiento",
  preferred_foot: "Pie Hábil",
  is_active: "Estado",
  is_guest: "Tipo de Jugador",
  height: "Altura",
  date: "Fecha",
  field_id: "Sede",
  result: "Resultado",
  notes: "Notas",
  video_url: "Video",
  name: "Nombre",
  city: "Ciudad",
  team: "Equipo",
  player_id: "Jugador",
  match_id: "Partido",
};

export function formatFieldValue(field: string, val: unknown): string {
  if (val === null || val === undefined || val === "") {
    return "(vacío)";
  }

  if (typeof val === "boolean") {
    if (field === "is_active") return val ? "Sí" : "No";
    if (field === "is_guest") return val ? "Invitado" : "Habitual";
    return val ? "Sí" : "No";
  }

  if (field === "preferred_foot") {
    if (val === "right") return "Derecho";
    if (val === "left") return "Zurdo";
    if (val === "both") return "Ambidiestro";
  }

  if (field === "result") {
    if (val === "dark") return "Negro";
    if (val === "light") return "Blanco";
    if (val === "draw") return "Empate";
  }

  if (field === "team") {
    if (val === "dark") return "Negro";
    if (val === "light") return "Blanco";
  }

  if (field === "date" || field === "birth_date") {
    if (typeof val === "string" && /^\d{4}-\d{2}-\d{2}/.test(val)) {
      const [year, month, day] = val.split("T")[0].split("-");
      return `${day}/${month}/${year}`;
    }
  }

  return String(val);
}

export function computeFieldDiffs(
  oldData: Record<string, any> | null,
  newData: Record<string, any> | null,
  changedFields?: string[] | null,
): FieldDiff[] {
  if (!oldData && !newData) return [];

  const ignored = new Set(["id", "created_at", "updated_at"]);
  let keysToInspect: string[] = [];

  if (changedFields && changedFields.length > 0) {
    keysToInspect = changedFields.filter((k) => !ignored.has(k));
  } else if (oldData && newData) {
    const allKeys = new Set([...Object.keys(oldData), ...Object.keys(newData)]);
    keysToInspect = Array.from(allKeys).filter(
      (k) => !ignored.has(k) && oldData[k] !== newData[k],
    );
  } else if (newData) {
    keysToInspect = Object.keys(newData).filter((k) => !ignored.has(k));
  } else if (oldData) {
    keysToInspect = Object.keys(oldData).filter((k) => !ignored.has(k));
  }

  return keysToInspect.map((field) => {
    const rawOld = oldData ? oldData[field] : null;
    const rawNew = newData ? newData[field] : null;

    return {
      field,
      label: FIELD_LABELS[field] ?? field,
      oldValue: formatFieldValue(field, rawOld),
      newValue: formatFieldValue(field, rawNew),
    };
  });
}

export function getActionMeta(action: string): ActionMeta {
  switch (action) {
    case "INSERT":
      return {
        label: "Creación",
        badgeClass: "badge-success",
        icon: "material-symbols:add-circle",
      };
    case "UPDATE":
      return {
        label: "Edición",
        badgeClass: "badge-warning",
        icon: "material-symbols:edit",
      };
    case "DELETE":
      return {
        label: "Eliminación",
        badgeClass: "badge-error",
        icon: "material-symbols:delete",
      };
    default:
      return {
        label: action,
        badgeClass: "badge-neutral",
        icon: "material-symbols:info",
      };
  }
}

export function getTableMeta(table: string): TableMeta {
  switch (table) {
    case "players":
      return {
        label: "Jugadores",
        badgeClass: "badge-primary",
        icon: "material-symbols:person",
      };
    case "matches":
      return {
        label: "Partidos",
        badgeClass: "badge-secondary",
        icon: "material-symbols:sports-soccer",
      };
    case "match_players":
      return {
        label: "Plantel",
        badgeClass: "badge-accent",
        icon: "material-symbols:group",
      };
    case "fields":
      return {
        label: "Sedes",
        badgeClass: "badge-neutral",
        icon: "material-symbols:stadium",
      };
    default:
      return {
        label: table,
        badgeClass: "badge-ghost",
        icon: "material-symbols:table-chart",
      };
  }
}

export function getEntityDisplay(
  table: string,
  recordId: string,
  data: Record<string, any> | null,
): string {
  if (!data) {
    switch (table) {
      case "players":
        return `Jugador #${recordId}`;
      case "matches":
        return `Partido #${recordId}`;
      case "fields":
        return `Sede #${recordId}`;
      case "match_players":
        return `Plantel #${recordId}`;
      default:
        return `${table} #${recordId}`;
    }
  }

  switch (table) {
    case "players":
      if (data.nickname) return String(data.nickname);
      if (data.first_name || data.last_name) {
        return `${data.first_name ?? ""} ${data.last_name ?? ""}`.trim();
      }
      return `Jugador #${recordId}`;
    case "fields":
      return data.name ? String(data.name) : `Sede #${recordId}`;
    case "matches":
      if (data.date) {
        const [year, month, day] = String(data.date).split("T")[0].split("-");
        return `Partido ${day}/${month}/${year}`;
      }
      return `Partido #${recordId}`;
    case "match_players":
      return `Plantel #${recordId}`;
    default:
      return `${table} #${recordId}`;
  }
}

export function formatAuditDate(dateStr: string | null | undefined): string {
  if (!dateStr) return "-";
  try {
    const d = new Date(dateStr);
    if (isNaN(d.getTime())) return "-";
    const day = String(d.getDate()).padStart(2, "0");
    const month = String(d.getMonth() + 1).padStart(2, "0");
    const year = d.getFullYear();
    const hours = String(d.getHours()).padStart(2, "0");
    const minutes = String(d.getMinutes()).padStart(2, "0");
    return `${day}/${month}/${year} ${hours}:${minutes}`;
  } catch {
    return "-";
  }
}


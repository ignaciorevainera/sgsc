import type { Outcome } from "@/lib/stats/types";

export interface OutcomeConfig {
  label: string;
  color: string;
  bg: string;
  icon: string;
}

export const OUTCOME_CONFIGS: Record<Outcome, OutcomeConfig> = {
  W: {
    label: "Victoria",
    color: "text-success",
    bg: "bg-success/10",
    icon: "material-symbols:trophy",
  },
  L: {
    label: "Derrota",
    color: "text-error",
    bg: "bg-error/10",
    icon: "material-symbols:close",
  },
  D: {
    label: "Empate",
    color: "text-warning",
    bg: "bg-warning/10",
    icon: "material-symbols:equal",
  },
};

export function getOutcomeConfig(outcome: Outcome | string): OutcomeConfig {
  return OUTCOME_CONFIGS[outcome as Outcome] ?? OUTCOME_CONFIGS.L;
}

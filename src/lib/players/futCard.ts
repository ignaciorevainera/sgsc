import { calculatePercentage } from "@/lib/utils/math";

export function getInitials(nickname: string | null | undefined): string {
  return nickname ? nickname.substring(0, 2).toUpperCase() : "NN";
}

export function getWinRate(wins: number, matchesPlayed: number): number {
  return calculatePercentage(wins, matchesPlayed);
}

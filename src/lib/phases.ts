export const GROUP_PHASES = [
  "Grupo A",
  "Grupo B",
  "Grupo C",
  "Grupo D",
  "Grupo E",
  "Grupo F",
  "Grupo G",
  "Grupo H",
  "Grupo I",
  "Grupo J",
  "Grupo K",
  "Grupo L"
] as const;

export const KNOCKOUT_PHASES = [
  "16 avos",
  "Oitavas",
  "Quartas",
  "Semifinal",
  "Disputa do 3o lugar",
  "Final"
] as const;

export const MATCH_PHASES = [...GROUP_PHASES, ...KNOCKOUT_PHASES] as const;

export type GroupPhase = (typeof GROUP_PHASES)[number];
export type MatchPhase = (typeof MATCH_PHASES)[number];

export function isGroupPhase(phase: string): phase is GroupPhase {
  return GROUP_PHASES.includes(phase as GroupPhase);
}

export function isMatchPhase(phase: string): phase is MatchPhase {
  return MATCH_PHASES.includes(phase as MatchPhase);
}

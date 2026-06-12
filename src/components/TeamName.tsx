import { getTeamFlagCode } from "@/lib/team-flags";

type TeamFlagProps = {
  team: string;
  className?: string;
  decorative?: boolean;
};

type TeamNameProps = {
  team: string;
  className?: string;
  flagClassName?: string;
  nameClassName?: string;
};

export function TeamFlag({
  team,
  className = "",
  decorative = false
}: TeamFlagProps) {
  const flagCode = getTeamFlagCode(team);
  const baseClassName =
    "h-3.5 w-5 shrink-0 rounded-[2px] shadow-sm ring-1 ring-black/10";

  if (!flagCode) {
    return (
      <span
        aria-hidden="true"
        className={`${baseClassName} inline-block bg-field ${className}`}
      />
    );
  }

  return (
    <span
      aria-hidden={decorative}
      aria-label={decorative ? undefined : `Bandeira de ${team}`}
      className={`fi fi-${flagCode} ${baseClassName} ${className}`}
      role="img"
    />
  );
}

export function TeamName({
  team,
  className = "",
  flagClassName = "",
  nameClassName = ""
}: TeamNameProps) {
  return (
    <span
      className={`inline-flex min-w-0 items-center gap-2 ${className}`}
      title={team}
    >
      <TeamFlag team={team} className={flagClassName} decorative />
      <span className={nameClassName}>{team}</span>
    </span>
  );
}

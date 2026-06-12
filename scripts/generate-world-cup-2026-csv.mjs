import fs from "node:fs/promises";
import path from "node:path";

const FIFA_MATCHES_URL =
  "https://api.fifa.com/api/v3/calendar/matches?language=en&count=500&idCompetition=17&from=2026-06-01&to=2026-07-31";

const OFFICIAL_PAGE_URL =
  "https://www.fifa.com/en/tournaments/mens/worldcup/canadamexicousa2026/articles/match-schedule-fixtures-results-teams-stadiums";

const OUTPUT_DIR = path.resolve("data");
const SOURCE_CSV = path.join(OUTPUT_DIR, "world-cup-2026-matches-source.csv");
const IMPORT_CSV = path.join(OUTPUT_DIR, "world-cup-2026-matches-import.csv");
const README = path.join(OUTPUT_DIR, "world-cup-2026-matches.md");

function localized(value) {
  if (!value) return "";

  if (Array.isArray(value)) {
    return (
      value.find((item) => item.Locale?.toLowerCase() === "en-gb")
        ?.Description ??
      value[0]?.Description ??
      ""
    );
  }

  return localized(value.Name);
}

function placeholderToLabel(value) {
  if (!value) return "";

  const rankedGroup = value.match(/^([12])([A-L])$/);
  if (rankedGroup) {
    return `${rankedGroup[1]}o Grupo ${rankedGroup[2]}`;
  }

  const thirdPlaceGroup = value.match(/^3([A-L]+)$/);
  if (thirdPlaceGroup) {
    return `3o Grupo ${thirdPlaceGroup[1].split("").join("/")}`;
  }

  const winner = value.match(/^W(\d+)$/);
  if (winner) {
    return `Vencedor Jogo ${winner[1]}`;
  }

  const runnerUp = value.match(/^RU(\d+)$/);
  if (runnerUp) {
    return `Perdedor Jogo ${runnerUp[1]}`;
  }

  return value;
}

function teamOrPlaceholder(match, side) {
  const team = match[side];

  if (team) {
    return localized(team.TeamName);
  }

  return placeholderToLabel(side === "Home" ? match.PlaceHolderA : match.PlaceHolderB);
}

function phaseAndMultiplier(match) {
  const stage = localized(match.StageName);
  const group = localized(match.GroupName);

  if (stage === "First Stage") {
    return {
      phase: group.replace("Group ", "Grupo "),
      group: group.replace("Group ", "Grupo "),
      multiplier: 1,
    };
  }

  if (stage === "Round of 32") {
    return { phase: "16 avos", group: "", multiplier: 2 };
  }

  if (stage === "Round of 16") {
    return { phase: "Oitavas", group: "", multiplier: 2 };
  }

  if (stage === "Quarter-final") {
    return { phase: "Quartas", group: "", multiplier: 2 };
  }

  if (stage === "Semi-final") {
    return { phase: "Semifinal", group: "", multiplier: 3 };
  }

  if (stage === "Play-off for third place") {
    return { phase: "Disputa do 3o lugar", group: "", multiplier: 3 };
  }

  if (stage === "Final") {
    return { phase: "Final", group: "", multiplier: 3 };
  }

  return { phase: stage, group: "", multiplier: 1 };
}

function csvEscape(value) {
  const text = value == null ? "" : String(value);

  if (/[",\r\n]/.test(text)) {
    return `"${text.replaceAll('"', '""')}"`;
  }

  return text;
}

function toCsv(headers, rows) {
  return [
    headers.join(","),
    ...rows.map((row) => headers.map((header) => csvEscape(row[header])).join(",")),
  ].join("\n") + "\n";
}

async function writeIfChanged(filePath, content) {
  try {
    const existing = await fs.readFile(filePath, "utf8");

    if (existing === content) {
      console.log(`Unchanged ${filePath}`);
      return;
    }
  } catch (error) {
    if (error.code !== "ENOENT") {
      throw error;
    }
  }

  try {
    await fs.writeFile(filePath, content, "utf8");
    console.log(`Wrote ${filePath}`);
  } catch (error) {
    if (error.code !== "EBUSY") {
      throw error;
    }

    const parsed = path.parse(filePath);
    const pendingPath = path.join(parsed.dir, `${parsed.name}.pending${parsed.ext}`);
    await fs.writeFile(pendingPath, content, "utf8");
    console.warn(`Locked ${filePath}`);
    console.warn(`Wrote pending copy ${pendingPath}`);
  }
}

async function fetchMatches() {
  const response = await fetch(FIFA_MATCHES_URL, {
    headers: {
      accept: "application/json",
      "user-agent": "bolao-copa-amigos/1.0",
    },
  });

  if (!response.ok) {
    throw new Error(`FIFA API failed with ${response.status}`);
  }

  const payload = await response.json();

  if (!Array.isArray(payload.Results)) {
    throw new Error("FIFA API response did not include Results[]");
  }

  return payload.Results.sort((a, b) => a.MatchNumber - b.MatchNumber);
}

const matches = await fetchMatches();

if (matches.length !== 104) {
  throw new Error(`Expected 104 matches, received ${matches.length}`);
}

const sourceRows = matches.map((match) => {
  const phase = phaseAndMultiplier(match);
  const stadium = match.Stadium ?? {};

  return {
    match_number: match.MatchNumber,
    fifa_match_id: match.IdMatch,
    phase: phase.phase,
    group: phase.group,
    team_a: teamOrPlaceholder(match, "Home"),
    team_b: teamOrPlaceholder(match, "Away"),
    starts_at: match.Date,
    local_date: match.LocalDate,
    stadium: localized(stadium.Name),
    city: localized(stadium.CityName),
    country: stadium.IdCountry ?? "",
    multiplier: phase.multiplier,
  };
});

const importRows = sourceRows.map((row) => ({
  match_number: row.match_number,
  external_source: "fifa",
  external_id: row.fifa_match_id,
  phase: row.phase,
  team_a: row.team_a,
  team_b: row.team_b,
  starts_at: row.starts_at,
  score_a: "",
  score_b: "",
  status: "scheduled",
  multiplier: row.multiplier,
  venue: row.stadium,
  city: row.city,
  country: row.country,
  source_local_date: row.local_date,
  result_source: "manual",
}));

await fs.mkdir(OUTPUT_DIR, { recursive: true });

await writeIfChanged(
  SOURCE_CSV,
  toCsv(
    [
      "match_number",
      "fifa_match_id",
      "phase",
      "group",
      "team_a",
      "team_b",
      "starts_at",
      "local_date",
      "stadium",
      "city",
      "country",
      "multiplier",
    ],
    sourceRows,
  ),
);

await writeIfChanged(
  IMPORT_CSV,
  toCsv(
    [
      "match_number",
      "external_source",
      "external_id",
      "phase",
      "team_a",
      "team_b",
      "starts_at",
      "score_a",
      "score_b",
      "status",
      "multiplier",
      "venue",
      "city",
      "country",
      "source_local_date",
      "result_source",
    ],
    importRows,
  ),
);

await writeIfChanged(
  README,
  `# FIFA World Cup 2026 match CSVs

Generated from official FIFA data on ${new Date().toISOString()}.

Sources:

- Official FIFA fixtures page: ${OFFICIAL_PAGE_URL}
- FIFA calendar API: ${FIFA_MATCHES_URL}

Files:

- \`world-cup-2026-matches-source.csv\`: full audit CSV with FIFA match IDs, match numbers, stadiums, cities and local dates.
- \`world-cup-2026-matches-import.csv\`: CSV shaped for the enriched MVP \`public.matches\` table.

Notes:

- \`starts_at\` uses the FIFA API UTC \`Date\` field.
- \`source_local_date\` preserves the FIFA API \`LocalDate\` field for audit only. The app should continue using \`starts_at\` for prediction locks.
- \`external_source\` is \`fifa\`, and \`external_id\` is the FIFA \`IdMatch\`.
- Scores are intentionally blank in the import CSV because this is a calendar seed; results should be handled by the result sync/manual admin flow.
- The FIFA API may already include scores for matches played by the generation date. Those scores are not copied into the import CSV.
- \`Round of 32\` uses multiplier 2, matching the MVP's knockout-round multiplier intent.
`,
);

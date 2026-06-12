import { describe, expect, it } from "vitest";
import { getTeamFlagCode, normalizeTeamName } from "./team-flags";

describe("team flags", () => {
  it("normalizes accents, apostrophes and spacing", () => {
    expect(normalizeTeamName("  Côte d'Ivoire  ")).toBe("cote divoire");
    expect(normalizeTeamName("Curaçao")).toBe("curacao");
    expect(normalizeTeamName("Türkiye")).toBe("turkiye");
  });

  it("maps World Cup team names to flag-icons codes", () => {
    expect(getTeamFlagCode("Brazil")).toBe("br");
    expect(getTeamFlagCode("Korea Republic")).toBe("kr");
    expect(getTeamFlagCode("Côte d'Ivoire")).toBe("ci");
    expect(getTeamFlagCode("Curaçao")).toBe("cw");
    expect(getTeamFlagCode("Türkiye")).toBe("tr");
    expect(getTeamFlagCode("IR Iran")).toBe("ir");
    expect(getTeamFlagCode("England")).toBe("gb-eng");
    expect(getTeamFlagCode("Scotland")).toBe("gb-sct");
  });

  it("does not assign flags to unresolved knockout placeholders", () => {
    expect(getTeamFlagCode("Vencedor Jogo 73")).toBeNull();
    expect(getTeamFlagCode("1o Grupo A")).toBeNull();
    expect(getTeamFlagCode("3o Grupo A/B/C/D/F")).toBeNull();
  });
});

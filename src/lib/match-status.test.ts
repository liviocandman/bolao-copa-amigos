import { describe, expect, it } from "vitest";
import { getMatchState } from "./match-status";

describe("getMatchState", () => {
  it("returns open before starts_at", () => {
    expect(
      getMatchState(
        { status: "scheduled", starts_at: "2026-06-12T18:00:00.000Z" },
        new Date("2026-06-12T17:59:59.000Z")
      )
    ).toBe("open");
  });

  it("returns locked at starts_at", () => {
    expect(
      getMatchState(
        { status: "scheduled", starts_at: "2026-06-12T18:00:00.000Z" },
        new Date("2026-06-12T18:00:00.000Z")
      )
    ).toBe("locked");
  });

  it("returns finished when match is finished", () => {
    expect(
      getMatchState(
        { status: "finished", starts_at: "2026-06-12T18:00:00.000Z" },
        new Date("2026-06-12T17:00:00.000Z")
      )
    ).toBe("finished");
  });
});

import { describe, expect, it } from "vitest";
import { calculatePredictionPoints } from "./scoring";

describe("calculatePredictionPoints", () => {
  it("gives 5 points for exact non-draw score", () => {
    expect(
      calculatePredictionPoints({
        guessA: 2,
        guessB: 1,
        scoreA: 2,
        scoreB: 1
      })
    ).toEqual({ points: 5, isExact: true, isResult: true });
  });

  it("gives 4 points for exact draw", () => {
    expect(
      calculatePredictionPoints({
        guessA: 1,
        guessB: 1,
        scoreA: 1,
        scoreB: 1
      })
    ).toEqual({ points: 4, isExact: true, isResult: true });
  });

  it("gives 3 points for correct winner without exact score", () => {
    expect(
      calculatePredictionPoints({
        guessA: 3,
        guessB: 1,
        scoreA: 2,
        scoreB: 0
      })
    ).toEqual({ points: 3, isExact: false, isResult: true });
  });

  it("gives 2 points for correct draw without exact score", () => {
    expect(
      calculatePredictionPoints({
        guessA: 2,
        guessB: 2,
        scoreA: 0,
        scoreB: 0
      })
    ).toEqual({ points: 2, isExact: false, isResult: true });
  });

  it("applies phase multiplier", () => {
    expect(
      calculatePredictionPoints({
        guessA: 2,
        guessB: 0,
        scoreA: 2,
        scoreB: 0,
        multiplier: 3
      }).points
    ).toBe(15);
  });

  it("gives zero for a wrong result", () => {
    expect(
      calculatePredictionPoints({
        guessA: 0,
        guessB: 2,
        scoreA: 2,
        scoreB: 0
      })
    ).toEqual({ points: 0, isExact: false, isResult: false });
  });
});

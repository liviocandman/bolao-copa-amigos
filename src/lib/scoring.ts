export type ScoreInput = {
  guessA: number;
  guessB: number;
  scoreA: number;
  scoreB: number;
  multiplier?: 1 | 2 | 3;
};

export type ScoringResult = {
  points: number;
  isExact: boolean;
  isResult: boolean;
};

function resultDirection(scoreA: number, scoreB: number) {
  return Math.sign(scoreA - scoreB);
}

export function calculatePredictionPoints({
  guessA,
  guessB,
  scoreA,
  scoreB,
  multiplier = 1
}: ScoreInput): ScoringResult {
  const isExact = guessA === scoreA && guessB === scoreB;
  const isResult =
    resultDirection(guessA, guessB) === resultDirection(scoreA, scoreB);
  const actualDraw = scoreA === scoreB;
  let basePoints = 0;

  if (isExact) {
    basePoints = actualDraw ? 4 : 5;
  } else if (isResult) {
    basePoints = actualDraw ? 2 : 3;
  }

  return {
    points: basePoints * multiplier,
    isExact,
    isResult
  };
}

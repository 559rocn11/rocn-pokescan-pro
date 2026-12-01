/**
 * Pure calculation utilities for Pokemon card condition, pricing multipliers,
 * and portfolio calculations.
 */

export type CardCondition = 'MINT' | 'NEAR_MINT' | 'LIGHTLY_PLAYED' | 'MODERATELY_PLAYED' | 'HEAVILY_PLAYED' | 'DAMAGED';

export interface ConditionScores {
  centeringLR: number; // e.g. 50 (meaning 50/50) to 70 (meaning 70/30)
  centeringTB: number;
  corners: number; // 1-10
  edges: number;   // 1-10
  surface: number; // 1-10
}

/**
 * Calculates condition multiplier on raw market price.
 * Near Mint = 1.0 (baseline)
 * Mint = 1.15
 * Lightly Played = 0.82
 * Moderately Played = 0.60
 * Heavily Played = 0.40
 * Damaged = 0.20
 */
export function getConditionMultiplier(condition: CardCondition): number {
  switch (condition) {
    case 'MINT': return 1.15;
    case 'NEAR_MINT': return 1.0;
    case 'LIGHTLY_PLAYED': return 0.82;
    case 'MODERATELY_PLAYED': return 0.60;
    case 'HEAVILY_PLAYED': return 0.40;
    case 'DAMAGED': return 0.20;
    default: return 1.0;
  }
}

/**
 * Estimates overall numeric condition grade (1.0 to 10.0) from component scores.
 * PSA standards: Centering within 55/45 front qualifies for 10; 60/40 for 9.
 */
export function calculateEstimatedGrade(scores: ConditionScores): {
  grade: number;
  gradeLabel: string;
  recommendedCompany: 'PSA' | 'BGS' | 'CGC';
  isPsa10Candidate: boolean;
} {
  const centeringDiff = Math.max(
    Math.abs(scores.centeringLR - 50),
    Math.abs(scores.centeringTB - 50)
  );

  let centeringGrade = 10;
  if (centeringDiff > 15) centeringGrade = 7;
  else if (centeringDiff > 10) centeringGrade = 8;
  else if (centeringDiff > 5) centeringGrade = 9;
  else centeringGrade = 10;

  // Weakest subgrade weight per BGS/CGC rules
  const subgrades = [scores.corners, scores.edges, scores.surface, centeringGrade];
  const minSubgrade = Math.min(...subgrades);
  const avgSubgrade = subgrades.reduce((a, b) => a + b, 0) / 4;

  // Grade cannot exceed lowest subgrade + 1.0
  const finalGrade = Math.min(avgSubgrade, minSubgrade + 1.0);
  const roundedGrade = Math.round(finalGrade * 2) / 2; // rounds to nearest 0.5

  const isPsa10Candidate = roundedGrade >= 9.5 && scores.corners >= 9.5 && scores.edges >= 9.5 && scores.surface >= 9.5 && centeringDiff <= 5;

  let gradeLabel = 'Good (6)';
  if (roundedGrade >= 10) gradeLabel = 'Gem Mint (10)';
  else if (roundedGrade >= 9.5) gradeLabel = 'Mint+ (9.5)';
  else if (roundedGrade >= 9) gradeLabel = 'Mint (9)';
  else if (roundedGrade >= 8.5) gradeLabel = 'Near Mint-Mint (8.5)';
  else if (roundedGrade >= 8) gradeLabel = 'Near Mint (8)';
  else if (roundedGrade >= 7) gradeLabel = 'Near Mint- (7)';
  else gradeLabel = `Excellent/Played (${roundedGrade})`;

  // Recommend grading company based on strengths
  let recommendedCompany: 'PSA' | 'BGS' | 'CGC' = 'PSA';
  if (scores.corners === 10 && scores.edges === 10 && scores.surface === 10 && centeringDiff <= 2) {
    recommendedCompany = 'BGS'; // BGS Black Label potential!
  } else if (roundedGrade >= 9) {
    recommendedCompany = 'PSA'; // Highest liquidity and resale multiplier
  } else {
    recommendedCompany = 'CGC'; // Affordable tier and strict grading
  }

  return {
    grade: roundedGrade,
    gradeLabel,
    recommendedCompany,
    isPsa10Candidate
  };
}

/**
 * Calculates profit/loss analysis for grading a card.
 */
export function calculateGradingROI(params: {
  rawPrice: number;
  gradingFee: number;
  shippingAndInsurance: number;
  expectedGrade: number;
  psa10Price: number;
  psa9Price: number;
  psa8Price: number;
}): {
  netProfitExpected: number;
  roiPercentage: number;
  breakEvenGrade: number;
  recommendation: 'STRONGLY_RECOMMENDED' | 'MODERATE_OPPORTUNITY' | 'HOLD_RAW' | 'AVOID_GRADING';
} {
  const totalCost = params.rawPrice + params.gradingFee + params.shippingAndInsurance;
  
  // Weighted expected value
  let expectedValue = params.rawPrice;
  if (params.expectedGrade >= 9.5) {
    // 70% PSA 10, 30% PSA 9
    expectedValue = (0.7 * params.psa10Price) + (0.3 * params.psa9Price);
  } else if (params.expectedGrade >= 9.0) {
    // 30% PSA 10, 60% PSA 9, 10% PSA 8
    expectedValue = (0.3 * params.psa10Price) + (0.6 * params.psa9Price) + (0.1 * params.psa8Price);
  } else if (params.expectedGrade >= 8.0) {
    expectedValue = (0.2 * params.psa9Price) + (0.8 * params.psa8Price);
  } else {
    expectedValue = params.psa8Price * 0.75;
  }

  const netProfit = Math.round((expectedValue - totalCost) * 100) / 100;
  const roiPercentage = totalCost > 0 ? Math.round((netProfit / totalCost) * 100) : 0;

  // Determine break-even grade
  let breakEvenGrade = 9;
  if (params.psa8Price >= totalCost) breakEvenGrade = 8;
  else if (params.psa9Price >= totalCost) breakEvenGrade = 9;
  else breakEvenGrade = 10;

  let recommendation: 'STRONGLY_RECOMMENDED' | 'MODERATE_OPPORTUNITY' | 'HOLD_RAW' | 'AVOID_GRADING' = 'HOLD_RAW';
  if (roiPercentage > 40 && params.expectedGrade >= 9.0) {
    recommendation = 'STRONGLY_RECOMMENDED';
  } else if (roiPercentage > 15) {
    recommendation = 'MODERATE_OPPORTUNITY';
  } else if (roiPercentage < 0) {
    recommendation = 'AVOID_GRADING';
  }

  return {
    netProfitExpected: netProfit,
    roiPercentage,
    breakEvenGrade,
    recommendation
  };
}

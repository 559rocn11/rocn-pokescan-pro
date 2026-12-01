import test from 'node:test';
import assert from 'node:assert/strict';
import { getConditionMultiplier, calculateEstimatedGrade, calculateGradingROI } from './pricing';
import { calculatePullStats } from './pullRate';
import { evaluateTrade } from './trade';

test('getConditionMultiplier applies correct condition discount/premium', () => {
  assert.equal(getConditionMultiplier('MINT'), 1.15);
  assert.equal(getConditionMultiplier('NEAR_MINT'), 1.0);
  assert.equal(getConditionMultiplier('LIGHTLY_PLAYED'), 0.82);
  assert.equal(getConditionMultiplier('DAMAGED'), 0.20);
});

test('calculateEstimatedGrade identifies PSA 10 candidates', () => {
  const perfectScore = {
    centeringLR: 50,
    centeringTB: 50,
    corners: 10,
    edges: 10,
    surface: 10,
  };
  const result = calculateEstimatedGrade(perfectScore);
  assert.equal(result.grade, 10);
  assert.equal(result.isPsa10Candidate, true);
  assert.equal(result.recommendedCompany, 'BGS'); // All 10s has BGS Black Label shot!
});

test('calculateEstimatedGrade penalizes off-center and corner wear', () => {
  const flawedCard = {
    centeringLR: 68, // heavy skew
    centeringTB: 52,
    corners: 8,
    edges: 8,
    surface: 8.5,
  };
  const result = calculateEstimatedGrade(flawedCard);
  assert.ok(result.grade <= 8.5);
  assert.equal(result.isPsa10Candidate, false);
});

test('calculateGradingROI computes positive return on high value mint card', () => {
  const roi = calculateGradingROI({
    rawPrice: 100,
    gradingFee: 20,
    shippingAndInsurance: 10,
    expectedGrade: 9.5,
    psa10Price: 350,
    psa9Price: 140,
    psa8Price: 80,
  });

  assert.ok(roi.netProfitExpected > 100);
  assert.ok(roi.roiPercentage > 50);
  assert.equal(roi.recommendation, 'STRONGLY_RECOMMENDED');
});

test('calculatePullStats ranks Special Illustration Rares as high pull scores', () => {
  const stats = calculatePullStats('Special Illustration Rare', 180);
  assert.equal(stats.rarityTier, 'SPECIAL_ILLUSTRATION');
  assert.ok(stats.score >= 90);
  assert.equal(stats.pullDifficulty, 'MYTHIC');
});

test('evaluateTrade evaluates balanced and overpay trades accurately', () => {
  const evenTrade = evaluateTrade(100, 102);
  assert.equal(evenTrade.fairnessRating, 'VERY_FAIR');

  const overpayTrade = evaluateTrade(200, 100);
  assert.equal(overpayTrade.fairnessRating, 'UNFAIR');
  assert.ok(overpayTrade.difference < 0);
});

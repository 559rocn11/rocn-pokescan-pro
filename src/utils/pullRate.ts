/**
 * Pure calculation utilities for Pokemon card pull rates, rarity scores,
 * and collector tiers.
 */

export type RarityTier =
  | 'COMMON'
  | 'UNCOMMON'
  | 'RARE'
  | 'DOUBLE_RARE'            // ex, V, VMAX
  | 'ULTRA_RARE'             // Full Art
  | 'ILLUSTRATION_RARE'      // IR
  | 'SPECIAL_ILLUSTRATION'   // SIR (e.g. Charizard SIR, Moonbreon)
  | 'HYPER_RARE'             // Gold / Rainbow
  | 'PROMO'
  | 'SECRET_RARE';

export interface PullStats {
  score: number;             // 1 to 100
  rarityTier: RarityTier;
  tierLabel: string;
  badgeColor: string;
  oddsText: string;          // e.g. "1 in 288 packs (~8 Booster Boxes)"
  pullDifficulty: 'COMMON' | 'UNCOMMON' | 'RARE' | 'EPIC' | 'GRAIL' | 'MYTHIC';
  estimatedPacksToHit: number;
}

/**
 * Calculates a 1-100 collector pull score and odds based on rarity and market value.
 */
export function calculatePullStats(rarityName: string, marketPrice: number): PullStats {
  const norm = (rarityName || '').toLowerCase().trim();

  let score = 25;
  let rarityTier: RarityTier = 'RARE';
  let tierLabel = 'Rare';
  let badgeColor = 'bg-blue-500/20 text-blue-400 border-blue-500/30';
  let oddsText = '1 in 4 packs';
  let pullDifficulty: PullStats['pullDifficulty'] = 'COMMON';
  let estimatedPacksToHit = 4;

  if (norm.includes('special illustration') || norm.includes('sir') || norm.includes('alt art') || norm.includes('alternate art')) {
    rarityTier = 'SPECIAL_ILLUSTRATION';
    tierLabel = 'Special Illustration Rare (SIR)';
    badgeColor = 'bg-purple-500/20 text-purple-300 border-purple-500/40';
    estimatedPacksToHit = 144;
    oddsText = '1 in 144 packs (~4 Booster Boxes)';
    score = 92;
    pullDifficulty = 'GRAIL';
  } else if (norm.includes('hyper rare') || norm.includes('gold') || norm.includes('rainbow')) {
    rarityTier = 'HYPER_RARE';
    tierLabel = 'Hyper Rare (Gold)';
    badgeColor = 'bg-amber-500/20 text-amber-300 border-amber-500/40';
    estimatedPacksToHit = 96;
    oddsText = '1 in 96 packs (~2.7 Booster Boxes)';
    score = 88;
    pullDifficulty = 'EPIC';
  } else if (norm.includes('illustration rare') || norm.includes('art rare') || norm.includes('gallery')) {
    rarityTier = 'ILLUSTRATION_RARE';
    tierLabel = 'Illustration Rare (IR)';
    badgeColor = 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40';
    estimatedPacksToHit = 36;
    oddsText = '1 in 36 packs (1 Booster Box)';
    score = 75;
    pullDifficulty = 'RARE';
  } else if (norm.includes('ultra rare') || norm.includes('full art')) {
    rarityTier = 'ULTRA_RARE';
    tierLabel = 'Ultra Rare (Full Art)';
    badgeColor = 'bg-pink-500/20 text-pink-300 border-pink-500/40';
    estimatedPacksToHit = 24;
    oddsText = '1 in 24 packs';
    score = 65;
    pullDifficulty = 'RARE';
  } else if (norm.includes('double rare') || norm.includes(' ex') || norm.endsWith('ex') || norm.includes('vmax') || norm.includes('vstar')) {
    rarityTier = 'DOUBLE_RARE';
    tierLabel = 'Double Rare (ex)';
    badgeColor = 'bg-cyan-500/20 text-cyan-300 border-cyan-500/40';
    estimatedPacksToHit = 8;
    oddsText = '1 in 8 packs';
    score = 50;
    pullDifficulty = 'UNCOMMON';
  } else if (norm.includes('holo') || norm.includes('rare')) {
    rarityTier = 'RARE';
    tierLabel = 'Holo Rare';
    badgeColor = 'bg-blue-500/20 text-blue-300 border-blue-500/40';
    estimatedPacksToHit = 3;
    oddsText = '1 in 3 packs';
    score = 35;
    pullDifficulty = 'COMMON';
  } else if (norm.includes('uncommon')) {
    rarityTier = 'UNCOMMON';
    tierLabel = 'Uncommon';
    badgeColor = 'bg-slate-500/20 text-slate-300 border-slate-500/40';
    estimatedPacksToHit = 1;
    oddsText = 'Guaranteed 3 per pack';
    score = 15;
    pullDifficulty = 'COMMON';
  } else if (norm.includes('promo')) {
    rarityTier = 'PROMO';
    tierLabel = 'Black Star Promo';
    badgeColor = 'bg-yellow-500/20 text-yellow-300 border-yellow-500/40';
    estimatedPacksToHit = 1;
    oddsText = 'Promo Exclusive';
    score = 60;
    pullDifficulty = 'UNCOMMON';
  }

  // Value bump adjustment
  if (marketPrice > 150) {
    score = Math.min(99, score + 10);
    pullDifficulty = 'MYTHIC';
  } else if (marketPrice > 75) {
    score = Math.min(96, score + 6);
    if (pullDifficulty === 'RARE') pullDifficulty = 'EPIC';
  }

  return {
    score,
    rarityTier,
    tierLabel,
    badgeColor,
    oddsText,
    pullDifficulty,
    estimatedPacksToHit
  };
}

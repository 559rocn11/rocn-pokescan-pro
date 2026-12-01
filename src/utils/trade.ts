/**
 * Pure calculation utilities for two-sided trade negotiations and fair-trade evaluation.
 */

export interface TradeSide {
  cards: Array<{ id: string; name: string; price: number; condition: string }>;
}

export interface TradeAnalysis {
  myTotal: number;
  friendTotal: number;
  difference: number; // positive = friend is giving more; negative = user is giving more
  percentDiff: number;
  fairnessRating: 'VERY_FAIR' | 'FAIR' | 'SLIGHT_OVERPAY' | 'SLIGHT_UNDERPAY' | 'UNFAIR';
  fairnessLabel: string;
  badgeClass: string;
  suggestion: string;
}

export function evaluateTrade(myTotal: number, friendTotal: number): TradeAnalysis {
  const diff = Math.round((friendTotal - myTotal) * 100) / 100;
  const base = Math.max(myTotal, friendTotal, 1);
  const percentDiff = Math.round((Math.abs(diff) / base) * 1000) / 10;

  let fairnessRating: TradeAnalysis['fairnessRating'] = 'FAIR';
  let fairnessLabel = 'Fair Trade';
  let badgeClass = 'bg-emerald-500/20 text-emerald-400 border-emerald-500/30';
  let suggestion = 'Both sides are well balanced within market value variance.';

  if (myTotal === 0 && friendTotal === 0) {
    return {
      myTotal: 0,
      friendTotal: 0,
      difference: 0,
      percentDiff: 0,
      fairnessRating: 'VERY_FAIR',
      fairnessLabel: 'Add Cards to Compare',
      badgeClass: 'bg-slate-700/50 text-slate-400 border-slate-600',
      suggestion: 'Select cards from your vault and your friend’s collection to evaluate fairness.'
    };
  }

  if (percentDiff <= 5) {
    fairnessRating = 'VERY_FAIR';
    fairnessLabel = 'Even Trade (Within 5%)';
    badgeClass = 'bg-emerald-500/20 text-emerald-400 border-emerald-500/30';
    suggestion = `Virtually identical market value (diff: $${Math.abs(diff).toFixed(2)}). Great trade for both!`;
  } else if (percentDiff <= 12) {
    fairnessRating = 'FAIR';
    fairnessLabel = diff > 0 ? 'Favorable to You (+ ' + percentDiff + '%)' : 'Slight Friend Edge (- ' + percentDiff + '%)';
    badgeClass = 'bg-teal-500/20 text-teal-300 border-teal-500/30';
    suggestion = diff > 0 
      ? `You receive $${Math.abs(diff).toFixed(2)} more in market value.`
      : `You are offering $${Math.abs(diff).toFixed(2)} more in market value.`;
  } else if (diff < 0) {
    // User is giving significantly more
    fairnessRating = percentDiff > 25 ? 'UNFAIR' : 'SLIGHT_OVERPAY';
    fairnessLabel = percentDiff > 25 ? 'Unbalanced Overpay (- ' + percentDiff + '%)' : 'Overpay (- ' + percentDiff + '%)';
    badgeClass = percentDiff > 25 ? 'bg-rose-500/20 text-rose-400 border-rose-500/40' : 'bg-amber-500/20 text-amber-300 border-amber-500/30';
    suggestion = `You are overpaying by $${Math.abs(diff).toFixed(2)}. Consider asking friend to add a $${Math.abs(diff).toFixed(2)} card or cash.`;
  } else {
    // Friend is giving significantly more
    fairnessRating = percentDiff > 25 ? 'UNFAIR' : 'SLIGHT_UNDERPAY';
    fairnessLabel = percentDiff > 25 ? 'Heavy Underpay (+ ' + percentDiff + '%)' : 'Underpay (+ ' + percentDiff + '%)';
    badgeClass = percentDiff > 25 ? 'bg-amber-500/20 text-amber-300 border-amber-500/40' : 'bg-cyan-500/20 text-cyan-300 border-cyan-500/30';
    suggestion = `Friend is overpaying by $${Math.abs(diff).toFixed(2)}. Make sure they are okay with this trade balance.`;
  }

  return {
    myTotal: Math.round(myTotal * 100) / 100,
    friendTotal: Math.round(friendTotal * 100) / 100,
    difference: diff,
    percentDiff,
    fairnessRating,
    fairnessLabel,
    badgeClass,
    suggestion
  };
}

import React, { useState } from 'react';
import { X, ShieldCheck, DollarSign, Award, Flame, Tag, Calendar, Trash2, ArrowUpRight, CheckCircle2, AlertCircle, Barcode } from 'lucide-react';
import { PokemonCard } from '../types/pokemon';
import { calculateGradingROI } from '../utils/pricing';
import { ThreeDCardEffect } from './ThreeDCardEffect';

interface CardDetailModalProps {
  card: PokemonCard | null;
  onClose: () => void;
  onToggleTrade: (cardId: string) => void;
  onDeleteCard: (cardId: string) => void;
}

export const CardDetailModal: React.FC<CardDetailModalProps> = ({
  card,
  onClose,
  onToggleTrade,
  onDeleteCard
}) => {
  const [showCenteringGrid, setShowCenteringGrid] = useState<boolean>(true);
  const [gradingFee, setGradingFee] = useState<number>(19.99);

  if (!card) return null;

  // Calculate grading ROI
  const rawPrice = card.prices.rawNearMint || card.prices.rawMarket || 50;
  const psa10Price = card.prices.psa10 || (rawPrice * 2.8);
  const psa9Price = card.prices.psa9 || (rawPrice * 1.25);
  const psa8Price = card.prices.psa8 || (rawPrice * 0.9);

  const roiAnalysis = calculateGradingROI({
    rawPrice,
    gradingFee,
    shippingAndInsurance: 8.00,
    expectedGrade: card.conditionScores?.gradeNumber || 9.5,
    psa10Price,
    psa9Price,
    psa8Price
  });

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/90 backdrop-blur-md p-3 sm:p-5 overflow-y-auto">
      <div className="relative w-full max-w-4xl bg-slate-900 border border-slate-800 rounded-3xl overflow-hidden shadow-2xl flex flex-col my-auto max-h-[94vh]">
        
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-800 bg-slate-950/70">
          <div className="flex items-center gap-3">
            <span className="text-xs px-2.5 py-0.5 rounded-full font-bold bg-red-500/20 text-red-400 border border-red-500/30">
              {card.set} #{card.number}
            </span>
            <h2 className="text-base font-bold text-white truncate max-w-xs sm:max-w-md">
              {card.name}
            </h2>
          </div>
          <button
            onClick={onClose}
            aria-label="Close card detail modal"
            className="p-2 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800 transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content */}
        <div className="p-6 overflow-y-auto space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-8">
            
            {/* Left: Card / Slab Artwork Display in Interactive 3D */}
            <div className="md:col-span-5 flex flex-col items-center">
              <div className="w-full max-w-[280px]">
                <ThreeDCardEffect
                  image={card.image}
                  name={card.name}
                  rarity={card.rarity}
                  isSlab={card.isSlab}
                  slabCompany={card.slabDetails?.company}
                  slabGrade={card.slabDetails?.grade}
                  slabLabel={card.slabDetails?.label}
                  certNumber={card.slabDetails?.certNumber}
                  showHolo={true}
                />
              </div>

              <div className="flex items-center gap-2 mt-2">
                <span className={`text-[11px] font-bold px-2.5 py-0.5 rounded-full border ${
                  card.forTrade
                    ? 'text-cyan-400 bg-cyan-500/10 border-cyan-500/30'
                    : 'text-amber-400 bg-amber-500/10 border-amber-500/30'
                }`}>
                  {card.forTrade ? 'Available for Trade' : 'Personal Vault / Grail'}
                </span>
                <span className="text-[10px] font-mono text-slate-400">
                  Tilt card to see 3D holo
                </span>
              </div>

              {card.pokedexEntry && (
                <p className="text-xs text-slate-400 text-center mt-3 italic max-w-xs">
                  "{card.pokedexEntry}"
                </p>
              )}
            </div>

            {/* Right: Technical Stats, Pricing & Grading Evaluation */}
            <div className="md:col-span-7 space-y-5">
              
              {/* Badges & Condition Score */}
              <div className="flex flex-wrap items-center gap-2">
                <span className="px-2.5 py-1 rounded-full text-xs font-bold bg-amber-500/20 text-amber-300 border border-amber-500/30">
                  {card.isSlab ? `${card.slabDetails?.company} ${card.slabDetails?.label}` : `Condition: ${card.condition.replace('_', ' ')}`}
                </span>
                <span className="px-2.5 py-1 rounded-full text-xs font-mono font-bold bg-purple-500/20 text-purple-300 border border-purple-500/30">
                  Pull Score: {card.pullScore}/100
                </span>
                {card.estimatedOdds && (
                  <span className="px-2.5 py-1 rounded-full text-xs font-mono text-slate-300 bg-slate-800/80 border border-slate-700">
                    {card.estimatedOdds}
                  </span>
                )}
              </div>

              {/* Pricing Matrix */}
              <div className="p-4 rounded-2xl bg-slate-950/80 border border-slate-800 space-y-3">
                <div className="flex items-center justify-between border-b border-slate-800/80 pb-2">
                  <span className="text-xs font-bold text-slate-200 flex items-center gap-1.5">
                    <DollarSign className="w-4 h-4 text-emerald-400" />
                    Market Valuation Matrix
                  </span>
                  <span className="text-[11px] font-mono text-emerald-400">
                    Active TCG Ticker
                  </span>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-center text-xs">
                  <div className="p-2.5 rounded-xl bg-slate-900 border border-slate-800">
                    <div className="text-[10px] text-slate-400 uppercase font-mono">Raw NM</div>
                    <div className="text-base font-black text-white">${card.prices.rawMarket.toFixed(2)}</div>
                    <div className="text-[9px] text-slate-500">Ungraded</div>
                  </div>
                  <div className="p-2.5 rounded-xl bg-slate-900 border border-slate-800">
                    <div className="text-[10px] text-slate-400 uppercase font-mono">PSA 10</div>
                    <div className="text-base font-black text-amber-400">${psa10Price.toFixed(2)}</div>
                    <div className="text-[9px] text-amber-500/80">Gem Mint</div>
                  </div>
                  <div className="p-2.5 rounded-xl bg-slate-900 border border-slate-800">
                    <div className="text-[10px] text-slate-400 uppercase font-mono">PSA 9</div>
                    <div className="text-base font-black text-slate-200">${psa9Price.toFixed(2)}</div>
                    <div className="text-[9px] text-slate-500">Mint</div>
                  </div>
                  <div className="p-2.5 rounded-xl bg-slate-900 border border-slate-800">
                    <div className="text-[10px] text-slate-400 uppercase font-mono">BGS 10</div>
                    <div className="text-base font-black text-purple-400">${(card.prices.bgs10 || psa10Price * 1.8).toFixed(2)}</div>
                    <div className="text-[9px] text-purple-400/80">Black Label</div>
                  </div>
                </div>

                {card.prices.boughtPrice && (
                  <div className="flex items-center justify-between text-xs pt-1 px-1 text-slate-400">
                    <span>Your Cost Basis: <strong className="text-white">${card.prices.boughtPrice.toFixed(2)}</strong></span>
                    <span>
                      Unrealized Gain: <strong className="text-emerald-400">
                        +${(card.prices.rawMarket - card.prices.boughtPrice).toFixed(2)}
                      </strong>
                    </span>
                  </div>
                )}
              </div>

              {/* Condition Subgrades Breakdown */}
              {card.conditionScores && (
                <div className="p-4 rounded-2xl bg-slate-950/80 border border-slate-800 space-y-2">
                  <div className="flex items-center justify-between text-xs font-bold text-slate-200">
                    <span className="flex items-center gap-1.5">
                      <ShieldCheck className="w-4 h-4 text-cyan-400" />
                      Physical Condition Subgrades
                    </span>
                    <span className="font-mono text-cyan-400">{card.conditionScores.estimatedGrade}</span>
                  </div>

                  <div className="grid grid-cols-4 gap-2 text-center text-xs">
                    <div className="p-2 rounded-xl bg-slate-900/60 border border-slate-800">
                      <div className="text-[10px] text-slate-400">Centering</div>
                      <div className="font-bold text-white">{card.conditionScores.centeringLR}</div>
                    </div>
                    <div className="p-2 rounded-xl bg-slate-900/60 border border-slate-800">
                      <div className="text-[10px] text-slate-400">Corners</div>
                      <div className="font-bold text-white">{card.conditionScores.corners}/10</div>
                    </div>
                    <div className="p-2 rounded-xl bg-slate-900/60 border border-slate-800">
                      <div className="text-[10px] text-slate-400">Edges</div>
                      <div className="font-bold text-white">{card.conditionScores.edges}/10</div>
                    </div>
                    <div className="p-2 rounded-xl bg-slate-900/60 border border-slate-800">
                      <div className="text-[10px] text-slate-400">Surface</div>
                      <div className="font-bold text-white">{card.conditionScores.surface}/10</div>
                    </div>
                  </div>

                  {card.conditionScores.conditionSummary && (
                    <p className="text-[11px] text-slate-400 pt-1">
                      {card.conditionScores.conditionSummary}
                    </p>
                  )}
                </div>
              )}

              {/* Grading Recommendation Tool */}
              <div className="p-4 rounded-2xl bg-gradient-to-br from-slate-950 to-slate-900 border border-slate-800 space-y-2.5">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-slate-200 flex items-center gap-1.5">
                    <Award className="w-4 h-4 text-amber-400" />
                    Should You Grade with PSA/CGC?
                  </span>
                  <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                    roiAnalysis.recommendation === 'STRONGLY_RECOMMENDED'
                      ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30'
                      : 'bg-amber-500/20 text-amber-300 border border-amber-500/30'
                  }`}>
                    {roiAnalysis.recommendation.replace('_', ' ')}
                  </span>
                </div>

                <div className="flex items-center justify-between text-xs text-slate-300">
                  <span>Expected Net Return: <strong className="text-emerald-400 font-mono">+${roiAnalysis.netProfitExpected.toFixed(2)}</strong></span>
                  <span>ROI: <strong className="text-cyan-400 font-mono">+{roiAnalysis.roiPercentage}%</strong></span>
                  <span>Break-Even Grade: <strong className="text-white font-mono">PSA {roiAnalysis.breakEvenGrade}</strong></span>
                </div>
              </div>

              {/* Controls */}
              <div className="flex items-center justify-between pt-2 border-t border-slate-800">
                <button
                  onClick={() => onDeleteCard(card.id)}
                  className="px-3 py-2 rounded-xl text-xs text-rose-400 hover:bg-rose-500/10 border border-rose-500/20 flex items-center gap-1.5 transition"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  Remove from Vault
                </button>

                <div className="flex items-center gap-2">
                  <button
                    onClick={() => onToggleTrade(card.id)}
                    className={`px-4 py-2 rounded-xl text-xs font-bold border transition flex items-center gap-1.5 ${
                      card.forTrade
                        ? 'bg-cyan-500/20 text-cyan-300 border-cyan-500/40 hover:bg-cyan-500/30'
                        : 'bg-slate-800 text-slate-300 border-slate-700 hover:bg-slate-700'
                    }`}
                  >
                    {card.forTrade ? 'In Trade Binder (Available)' : 'Mark Available for Trade'}
                  </button>
                  <button
                    onClick={onClose}
                    className="px-5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-white text-xs font-semibold transition"
                  >
                    Done
                  </button>
                </div>
              </div>

            </div>
          </div>
        </div>

      </div>
    </div>
  );
};

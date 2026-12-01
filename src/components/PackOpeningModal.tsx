import React, { useState } from 'react';
import { X, Sparkles, Flame, CheckCircle, Package, ArrowRight, RotateCw, Trophy } from 'lucide-react';
import confetti from 'canvas-confetti';
import { PokemonCard } from '../types/pokemon';
import { BOOSTER_PACK_SETS } from '../data/pokemonConstants';

interface PackOpeningModalProps {
  isOpen: boolean;
  onClose: () => void;
  onAddCardToVault: (card: PokemonCard) => void;
}

export const PackOpeningModal: React.FC<PackOpeningModalProps> = ({
  isOpen,
  onClose,
  onAddCardToVault
}) => {
  const [selectedPackIndex, setSelectedPackIndex] = useState<number>(0);
  const [packState, setPackState] = useState<'SELECT' | 'RIPPING' | 'REVEALING' | 'SUMMARY'>('SELECT');
  const [revealedCardIndex, setRevealedCardIndex] = useState<number>(0);
  const [currentPackResult, setCurrentPackResult] = useState<any | null>(null);
  const [isOpening, setIsOpening] = useState<boolean>(false);
  const [packsOpenedTonight, setPacksOpenedTonight] = useState<number>(0);

  if (!isOpen) return null;

  const currentPack = BOOSTER_PACK_SETS[selectedPackIndex] || BOOSTER_PACK_SETS[0];

  const handleRipPack = async () => {
    setIsOpening(true);
    setPackState('RIPPING');

    try {
      const res = await fetch('/api/open-pack', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ packId: currentPack.id })
      });
      const data = await res.json();

      setTimeout(() => {
        setCurrentPackResult(data);
        setPackState('REVEALING');
        setRevealedCardIndex(0);
        setIsOpening(false);
        setPacksOpenedTonight(prev => prev + 1);

        if (data.isBigHit) {
          confetti({
            particleCount: 80,
            spread: 90,
            origin: { y: 0.5 }
          });
        }
      }, 900);
    } catch (err) {
      console.error(err);
      setIsOpening(false);
      setPackState('SELECT');
    }
  };

  const handleAddHitToVault = () => {
    if (!currentPackResult?.hitCard) return;

    const hit = currentPackResult.hitCard;
    const newCard: PokemonCard = {
      id: `pack-hit-${Date.now()}`,
      name: hit.name,
      set: currentPack.name,
      number: hit.number || "001",
      rarity: hit.rarity || "Special Illustration Rare",
      releaseYear: currentPack.year,
      image: hit.image,
      variant: "SECRET_RARE",
      isSlab: false,
      condition: "MINT",
      conditionScores: {
        centeringLR: "51/49",
        centeringTB: "50/50",
        corners: 10,
        edges: 9.5,
        surface: 10,
        estimatedGrade: "PSA 10 Candidate (Gem Mint)",
        gradeNumber: 9.8,
        conditionSummary: "Pack fresh mint pull! Razor sharp corners and vivid holofoil."
      },
      prices: {
        rawMarket: hit.prices?.rawMarket || 80,
        rawNearMint: hit.prices?.rawNearMint || hit.prices?.rawMarket || 80,
        psa10: hit.prices?.psa10 || (hit.prices?.rawMarket ? hit.prices.rawMarket * 2.8 : 220),
        psa9: hit.prices?.psa9 || (hit.prices?.rawMarket ? hit.prices.rawMarket * 1.3 : 110),
        boughtPrice: currentPack.msrp
      },
      pullScore: hit.pullScore || 92,
      estimatedOdds: hit.estimatedOdds || "1 in 144 packs",
      tags: ["Pack Fresh", currentPack.name, "Pulled Tonight"],
      forTrade: false,
      isGrail: hit.prices?.rawMarket > 100,
      dateAdded: new Date().toISOString().split('T')[0],
      notes: `Pulled fresh tonight from ${currentPack.name} booster pack!`
    };

    onAddCardToVault(newCard);
    setPackState('SUMMARY');
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/90 backdrop-blur-md p-3 sm:p-5 overflow-y-auto">
      <div className="relative w-full max-w-3xl bg-slate-900 border border-slate-800 rounded-3xl overflow-hidden shadow-2xl flex flex-col my-auto max-h-[94vh]">
        
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-800 bg-slate-950/70">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-2xl bg-red-500/20 text-red-400 border border-red-500/30">
              <Package className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-white flex items-center gap-2">
                Booster Pack Ripper &amp; Logger
                <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-300 border border-amber-500/30">
                  {packsOpenedTonight} Opened Tonight
                </span>
              </h2>
              <p className="text-xs text-slate-400">Open your packs tonight, track pull rates, and log hits immediately</p>
            </div>
          </div>
          <button
            onClick={onClose}
            aria-label="Close pack ripper"
            className="p-2 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800 transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="p-6 overflow-y-auto flex flex-col items-center">
          
          {packState === 'SELECT' && (
            <div className="w-full space-y-6">
              <div>
                <label className="text-xs font-semibold text-slate-300 block mb-2">
                  Select Booster Pack To Rip:
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  {BOOSTER_PACK_SETS.map((p, idx) => (
                    <button
                      key={p.id}
                      onClick={() => setSelectedPackIndex(idx)}
                      className={`p-4 rounded-2xl border text-left transition relative overflow-hidden flex flex-col justify-between ${
                        selectedPackIndex === idx
                          ? 'bg-gradient-to-br from-red-950/60 to-slate-900 border-red-500 ring-2 ring-red-500/30'
                          : 'bg-slate-950/80 border-slate-800 hover:border-slate-700'
                      }`}
                    >
                      <div>
                        <div className="flex items-center justify-between mb-2">
                          <span className="text-xs font-mono px-2 py-0.5 rounded bg-slate-900 text-slate-400 border border-slate-800">
                            {p.year}
                          </span>
                          <span className="text-xs font-bold text-emerald-400">
                            ${p.msrp.toFixed(2)} MSRP
                          </span>
                        </div>
                        <h4 className="font-bold text-white text-sm mb-1">{p.name}</h4>
                        <p className="text-[11px] text-slate-400 mb-2">{p.series}</p>
                      </div>

                      <div className="text-[10px] text-amber-300 font-mono bg-amber-500/10 px-2 py-1 rounded border border-amber-500/20">
                        Chase: {p.topHits[0]}
                      </div>
                    </button>
                  ))}
                </div>
              </div>

              {/* Pack Art Visual & Rip Button */}
              <div className="flex flex-col items-center justify-center p-6 bg-slate-950/60 rounded-3xl border border-slate-800/80">
                <div className="relative group cursor-pointer mb-5" onClick={handleRipPack}>
                  <div className={`w-48 h-68 rounded-2xl bg-gradient-to-br ${currentPack.color} p-4 flex flex-col justify-between shadow-2xl border-2 border-white/20 transform group-hover:scale-105 transition duration-300`}>
                    <div className="flex justify-between items-center text-[10px] font-black uppercase tracking-wider text-white/90">
                      <span>10 ADDITIONAL CARDS</span>
                      <span>SV</span>
                    </div>

                    <div className="text-center my-auto">
                      <div className="text-xs font-black uppercase text-white/80 tracking-widest">POKÉMON TCG</div>
                      <div className="text-xl font-black text-white uppercase tracking-tight shadow-sm drop-shadow">
                        {currentPack.name}
                      </div>
                    </div>

                    {/* Tear strip bar */}
                    <div className="w-full py-1.5 rounded-lg bg-black/40 border border-white/30 text-center text-[10px] font-mono text-white/90 flex items-center justify-center gap-1 group-hover:bg-red-600 transition">
                      <Sparkles className="w-3 h-3 text-yellow-300" />
                      CLICK TO TEAR OPEN
                    </div>
                  </div>
                </div>

                <button
                  onClick={handleRipPack}
                  disabled={isOpening}
                  className="px-8 py-3 rounded-2xl bg-gradient-to-r from-red-600 via-rose-600 to-amber-500 text-white font-black text-sm shadow-xl shadow-red-600/30 hover:scale-105 transition cursor-pointer flex items-center gap-2"
                >
                  <Flame className="w-4 h-4 fill-white" />
                  RIP THIS PACK NOW (${currentPack.msrp.toFixed(2)})
                </button>
              </div>
            </div>
          )}

          {packState === 'RIPPING' && (
            <div className="py-16 flex flex-col items-center justify-center text-center space-y-4">
              <div className="w-16 h-16 rounded-full border-4 border-red-500 border-t-transparent animate-spin"></div>
              <h3 className="text-lg font-bold text-white">Tearing Booster Pack Foil...</h3>
              <p className="text-xs text-slate-400">Shuffling card slots and generating rarity roll...</p>
            </div>
          )}

          {packState === 'REVEALING' && currentPackResult && (
            <div className="w-full flex flex-col items-center space-y-6">
              
              {/* Hit Banner */}
              <div className="text-center">
                <span className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold ${
                  currentPackResult.isBigHit 
                    ? 'bg-amber-500/20 text-amber-300 border border-amber-500/40 animate-pulse'
                    : 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/40'
                }`}>
                  <Trophy className="w-3.5 h-3.5" />
                  {currentPackResult.isBigHit ? "SECRET RARE CHASE HIT PULLED!" : "PACK HIT REVEALED"}
                </span>
                <h3 className="text-2xl font-black text-white mt-1">
                  {currentPackResult.hitCard.name}
                </h3>
                <p className="text-xs text-slate-400">
                  {currentPackResult.hitCard.rarity} • {currentPack.name}
                </p>
              </div>

              {/* Card Holographic Showcase */}
              <div className="relative w-56 sm:w-64 aspect-5/7 rounded-2xl overflow-hidden border-2 border-amber-400/60 shadow-[0_0_35px_rgba(245,158,11,0.35)] bg-slate-950">
                <img
                  src={currentPackResult.hitCard.image}
                  alt={currentPackResult.hitCard.name}
                  className="w-full h-full object-contain"
                />
              </div>

              {/* Financial ROI Breakdown for this pack */}
              <div className="w-full max-w-md p-4 rounded-2xl bg-slate-950 border border-slate-800 grid grid-cols-3 gap-2 text-center text-xs">
                <div className="p-2 rounded-xl bg-slate-900 border border-slate-800">
                  <div className="text-slate-400 text-[10px] uppercase font-mono">Pack Cost</div>
                  <div className="font-bold text-white">${currentPackResult.packCost.toFixed(2)}</div>
                </div>
                <div className="p-2 rounded-xl bg-slate-900 border border-slate-800">
                  <div className="text-slate-400 text-[10px] uppercase font-mono">Hit Value</div>
                  <div className="font-black text-amber-400">${currentPackResult.hitCard.prices.rawMarket.toFixed(2)}</div>
                </div>
                <div className="p-2 rounded-xl bg-slate-900 border border-slate-800">
                  <div className="text-slate-400 text-[10px] uppercase font-mono">Net Pack ROI</div>
                  <div className={`font-black ${currentPackResult.profit >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
                    {currentPackResult.profit >= 0 ? `+ $${currentPackResult.profit.toFixed(2)}` : `- $${Math.abs(currentPackResult.profit).toFixed(2)}`}
                  </div>
                </div>
              </div>

              {/* Actions */}
              <div className="flex items-center gap-3">
                <button
                  onClick={() => setPackState('SELECT')}
                  className="px-4 py-2.5 rounded-xl border border-slate-700 text-xs font-semibold text-slate-300 hover:bg-slate-800 transition"
                >
                  Rip Another Pack
                </button>
                <button
                  onClick={handleAddHitToVault}
                  className="px-6 py-2.5 rounded-xl bg-gradient-to-r from-red-600 to-rose-600 text-white font-bold text-xs shadow-lg shadow-red-600/30 hover:from-red-500 hover:to-rose-500 transition flex items-center gap-2 cursor-pointer"
                >
                  <CheckCircle className="w-4 h-4" />
                  Add Hit to My Vault Binder
                </button>
              </div>

            </div>
          )}

          {packState === 'SUMMARY' && (
            <div className="py-10 text-center space-y-4">
              <div className="w-12 h-12 rounded-full bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 flex items-center justify-center mx-auto">
                <CheckCircle className="w-6 h-6" />
              </div>
              <h3 className="text-xl font-bold text-white">Card Successfully Added to Your Vault!</h3>
              <p className="text-xs text-slate-400 max-w-sm mx-auto">
                Your hit has been added to your collection with pack-fresh mint condition tags and updated into your portfolio value.
              </p>
              <div className="flex items-center justify-center gap-3 pt-2">
                <button
                  onClick={() => setPackState('SELECT')}
                  className="px-5 py-2.5 rounded-xl bg-red-600 text-white text-xs font-bold hover:bg-red-500 transition cursor-pointer"
                >
                  Open Pack #2 Tonight
                </button>
                <button
                  onClick={onClose}
                  className="px-4 py-2.5 rounded-xl border border-slate-700 text-xs font-semibold text-slate-300 hover:bg-slate-800 transition"
                >
                  View in Collection
                </button>
              </div>
            </div>
          )}

        </div>

      </div>
    </div>
  );
};

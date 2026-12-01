import React, { useState } from 'react';
import { Award, DollarSign, Calculator, HelpCircle, CheckCircle2, ArrowRight, TrendingUp, AlertTriangle } from 'lucide-react';
import { PokemonCard } from '../types/pokemon';
import { calculateGradingROI } from '../utils/pricing';

interface GradingCalculatorProps {
  cards: PokemonCard[];
}

export const GradingCalculator: React.FC<GradingCalculatorProps> = ({ cards }) => {
  const [selectedCardId, setSelectedCardId] = useState<string>(cards[0]?.id || '');
  const [gradingCompany, setGradingCompany] = useState<'PSA' | 'BGS' | 'CGC'>('PSA');
  const [rawCardValue, setRawCardValue] = useState<number>(cards[0]?.prices.rawMarket || 145);
  const [submissionFee, setSubmissionFee] = useState<number>(19.99);
  const [shippingAndInsurance, setShippingAndInsurance] = useState<number>(8.00);
  const [expectedGrade, setExpectedGrade] = useState<number>(9.5);
  const [customPsa10, setCustomPsa10] = useState<number>(420);
  const [customPsa9, setCustomPsa9] = useState<number>(175);
  const [customPsa8, setCustomPsa8] = useState<number>(130);

  const handleCardChange = (cardId: string) => {
    setSelectedCardId(cardId);
    const c = cards.find(item => item.id === cardId);
    if (c) {
      setRawCardValue(c.prices.rawMarket);
      setCustomPsa10(c.prices.psa10 || c.prices.rawMarket * 2.8);
      setCustomPsa9(c.prices.psa9 || c.prices.rawMarket * 1.25);
      setCustomPsa8(c.prices.psa8 || c.prices.rawMarket * 0.9);
      if (c.conditionScores?.gradeNumber) {
        setExpectedGrade(c.conditionScores.gradeNumber);
      }
    }
  };

  const roiResult = calculateGradingROI({
    rawPrice: rawCardValue,
    gradingFee: submissionFee,
    shippingAndInsurance,
    expectedGrade,
    psa10Price: customPsa10,
    psa9Price: customPsa9,
    psa8Price: customPsa8
  });

  return (
    <div className="space-y-6">
      
      {/* Header */}
      <div className="p-5 rounded-3xl bg-slate-950/80 border border-slate-800 shadow-xl">
        <div className="flex items-center gap-2 mb-1">
          <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-amber-500/20 text-amber-400 border border-amber-500/30">
            Professional Analytics
          </span>
          <span className="text-xs text-slate-400 font-mono">
            PSA • Beckett BGS • CGC Standards
          </span>
        </div>
        <h2 className="text-2xl font-black text-white">Grading Comparison &amp; ROI Simulator</h2>
        <p className="text-xs text-slate-400">
          Determine whether submitting your cards for grading will maximize profit or if holding raw is more prudent.
        </p>
      </div>

      {/* Main Calculator */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        
        {/* Left Inputs */}
        <div className="lg:col-span-6 p-5 rounded-3xl bg-slate-950/80 border border-slate-800 space-y-4">
          <h3 className="text-sm font-bold text-white flex items-center gap-2">
            <Calculator className="w-4 h-4 text-amber-400" />
            Card Submission Parameters
          </h3>

          {/* Quick Vault Card Selector */}
          <div>
            <label className="text-xs font-semibold text-slate-300 block mb-1">
              Select Card from Vault or Test Input:
            </label>
            <select
              value={selectedCardId}
              onChange={(e) => handleCardChange(e.target.value)}
              className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-800 text-xs text-white focus:outline-none focus:border-amber-500"
            >
              {cards.map(c => (
                <option key={c.id} value={c.id}>
                  {c.name} ({c.set}) - Raw ${c.prices.rawMarket.toFixed(2)}
                </option>
              ))}
            </select>
          </div>

          {/* Company Picker */}
          <div>
            <label className="text-xs font-semibold text-slate-300 block mb-1">
              Grading Company &amp; Service Level:
            </label>
            <div className="grid grid-cols-3 gap-2">
              {[
                { name: 'PSA Value ($19.99)', comp: 'PSA' as const, fee: 19.99 },
                { name: 'CGC Bulk ($15.00)', comp: 'CGC' as const, fee: 15.00 },
                { name: 'BGS Standard ($25.00)', comp: 'BGS' as const, fee: 25.00 }
              ].map((tier, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => {
                    setGradingCompany(tier.comp);
                    setSubmissionFee(tier.fee);
                  }}
                  className={`p-2 rounded-xl border text-left text-xs transition ${
                    submissionFee === tier.fee && gradingCompany === tier.comp
                      ? 'bg-amber-500/20 text-white border-amber-500 font-bold'
                      : 'bg-slate-900 border-slate-800 text-slate-400 hover:text-white'
                  }`}
                >
                  <div className="font-bold">{tier.comp}</div>
                  <div className="text-[10px] text-amber-400 font-mono">${tier.fee}</div>
                </button>
              ))}
            </div>
          </div>

          {/* Pricing Fields */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-semibold text-slate-300 block mb-1">
                Raw Card Value ($)
              </label>
              <input
                type="number"
                value={rawCardValue}
                onChange={(e) => setRawCardValue(parseFloat(e.target.value) || 0)}
                className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-800 text-xs text-white focus:outline-none focus:border-amber-500 font-mono"
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-slate-300 block mb-1">
                Grading Fee + Shipping ($)
              </label>
              <input
                type="number"
                value={submissionFee + shippingAndInsurance}
                onChange={(e) => {
                  const val = parseFloat(e.target.value) || 20;
                  setSubmissionFee(val - shippingAndInsurance);
                }}
                className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-800 text-xs text-white focus:outline-none focus:border-amber-500 font-mono"
              />
            </div>
          </div>

          {/* Expected Grade Slider */}
          <div>
            <div className="flex justify-between items-center text-xs font-semibold text-slate-300 mb-1">
              <span>Expected AI Optical Grade:</span>
              <span className="font-mono text-amber-400 font-bold">Grade {expectedGrade}</span>
            </div>
            <input
              type="range"
              min="8.0"
              max="10.0"
              step="0.5"
              value={expectedGrade}
              onChange={(e) => setExpectedGrade(parseFloat(e.target.value))}
              className="w-full accent-amber-500 cursor-pointer"
            />
            <div className="flex justify-between text-[10px] text-slate-500 font-mono">
              <span>8 (NM)</span>
              <span>8.5 (NM-MT)</span>
              <span>9 (Mint)</span>
              <span>9.5 (Mint+)</span>
              <span>10 (Gem Mint)</span>
            </div>
          </div>

          {/* Graded Market Target Values */}
          <div className="grid grid-cols-3 gap-2 text-xs">
            <div>
              <label className="text-[10px] font-mono text-slate-400 block mb-1">PSA 10 Market ($)</label>
              <input
                type="number"
                value={customPsa10}
                onChange={(e) => setCustomPsa10(parseFloat(e.target.value) || 0)}
                className="w-full px-2.5 py-1.5 rounded-lg bg-slate-900 border border-slate-800 text-xs text-amber-400 font-mono"
              />
            </div>
            <div>
              <label className="text-[10px] font-mono text-slate-400 block mb-1">PSA 9 Market ($)</label>
              <input
                type="number"
                value={customPsa9}
                onChange={(e) => setCustomPsa9(parseFloat(e.target.value) || 0)}
                className="w-full px-2.5 py-1.5 rounded-lg bg-slate-900 border border-slate-800 text-xs text-slate-200 font-mono"
              />
            </div>
            <div>
              <label className="text-[10px] font-mono text-slate-400 block mb-1">PSA 8 Market ($)</label>
              <input
                type="number"
                value={customPsa8}
                onChange={(e) => setCustomPsa8(parseFloat(e.target.value) || 0)}
                className="w-full px-2.5 py-1.5 rounded-lg bg-slate-900 border border-slate-800 text-xs text-slate-400 font-mono"
              />
            </div>
          </div>

        </div>

        {/* Right ROI Output & Verdict */}
        <div className="lg:col-span-6 flex flex-col justify-between p-6 rounded-3xl bg-gradient-to-br from-slate-950 to-slate-900 border border-slate-800 shadow-xl space-y-6">
          
          <div>
            <span className="text-xs font-mono font-bold text-slate-400 uppercase tracking-wider block mb-1">
              Calculated Submission Verdict
            </span>
            <div className="flex items-center gap-3">
              <h3 className="text-2xl font-black text-white">
                {roiResult.recommendation === 'STRONGLY_RECOMMENDED' && 'Grade Immediately! High ROI'}
                {roiResult.recommendation === 'MODERATE_OPPORTUNITY' && 'Moderate Opportunity'}
                {roiResult.recommendation === 'HOLD_RAW' && 'Hold Raw or Sell Ungraded'}
                {roiResult.recommendation === 'AVOID_GRADING' && 'Avoid Grading (Negative ROI)'}
              </h3>
            </div>
          </div>

          {/* Big Profit Stats */}
          <div className="grid grid-cols-2 gap-3 text-center">
            <div className="p-4 rounded-2xl bg-slate-900/80 border border-slate-800">
              <div className="text-[10px] uppercase font-mono text-slate-400">Net Expected Profit</div>
              <div className={`text-2xl font-black font-mono ${roiResult.netProfitExpected >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
                {roiResult.netProfitExpected >= 0 ? `+ $${roiResult.netProfitExpected.toFixed(2)}` : `- $${Math.abs(roiResult.netProfitExpected).toFixed(2)}`}
              </div>
              <div className="text-[10px] text-slate-400">After all grading fees</div>
            </div>

            <div className="p-4 rounded-2xl bg-slate-900/80 border border-slate-800">
              <div className="text-[10px] uppercase font-mono text-slate-400">Return on Investment</div>
              <div className={`text-2xl font-black font-mono ${roiResult.roiPercentage >= 0 ? 'text-cyan-400' : 'text-rose-400'}`}>
                {roiResult.roiPercentage >= 0 ? `+${roiResult.roiPercentage}%` : `${roiResult.roiPercentage}%`}
              </div>
              <div className="text-[10px] text-slate-400">Break-even at Grade {roiResult.breakEvenGrade}</div>
            </div>
          </div>

          {/* Explanatory breakdown */}
          <div className="p-4 rounded-2xl bg-slate-900/50 border border-slate-800 text-xs text-slate-300 space-y-2">
            <div className="flex justify-between">
              <span>Total Capital at Risk (Raw + Fees):</span>
              <strong className="text-white font-mono">${(rawCardValue + submissionFee + shippingAndInsurance).toFixed(2)}</strong>
            </div>
            <div className="flex justify-between">
              <span>Expected Value at Grade {expectedGrade}:</span>
              <strong className="text-emerald-400 font-mono">
                ${(rawCardValue + submissionFee + shippingAndInsurance + roiResult.netProfitExpected).toFixed(2)}
              </strong>
            </div>
            <div className="flex justify-between">
              <span>Break-even Threshold:</span>
              <span className="text-amber-400 font-mono">Must receive at least Grade {roiResult.breakEvenGrade}</span>
            </div>
          </div>

          {/* Quick Grading Standards comparison */}
          <div className="border-t border-slate-800 pt-3">
            <h4 className="text-xs font-bold text-white mb-2">Grading Company Criteria Comparison:</h4>
            <div className="grid grid-cols-3 gap-2 text-[11px]">
              <div className="p-2 rounded-xl bg-slate-900/40 border border-slate-800">
                <div className="font-bold text-red-400">PSA</div>
                <div className="text-slate-400">Centering: 55/45</div>
                <div className="text-slate-400">Highest Liquidity</div>
              </div>
              <div className="p-2 rounded-xl bg-slate-900/40 border border-slate-800">
                <div className="font-bold text-amber-400">BGS (Beckett)</div>
                <div className="text-slate-400">Centering: 50/50</div>
                <div className="text-slate-400">Black Label Grail</div>
              </div>
              <div className="p-2 rounded-xl bg-slate-900/40 border border-slate-800">
                <div className="font-bold text-cyan-400">CGC</div>
                <div className="text-slate-400">Strict Surface</div>
                <div className="text-slate-400">Lowest Turnaround</div>
              </div>
            </div>
          </div>

        </div>

      </div>

    </div>
  );
};

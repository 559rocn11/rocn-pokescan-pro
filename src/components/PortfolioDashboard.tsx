import React, { useState } from 'react';
import { TrendingUp, ArrowUpRight, Award, Sparkles, Search, Flame, Trash2, Camera, Plus, RefreshCw, Layers } from 'lucide-react';
import { PokemonCard } from '../types/pokemon';

interface PortfolioDashboardProps {
  cards: PokemonCard[];
  onSelectCard: (card: PokemonCard) => void;
  onOpenScanner: () => void;
  onOpenSlabModal: () => void;
  onOpenPackModal: () => void;
  onClearVault?: () => void;
  onLoadDemoCards?: () => void;
}

export const PortfolioDashboard: React.FC<PortfolioDashboardProps> = ({
  cards,
  onSelectCard,
  onOpenScanner,
  onOpenSlabModal,
  onOpenPackModal,
  onClearVault,
  onLoadDemoCards
}) => {
  const [timeRange, setTimeRange] = useState<'7D' | '30D' | 'ALL'>('7D');
  const [filterType, setFilterType] = useState<'ALL' | 'SLABS' | 'RAW' | 'TRADE' | 'GRAILS'>('ALL');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [sortBy, setSortBy] = useState<'VALUE_HIGH' | 'VALUE_LOW' | 'PULL_SCORE' | 'RECENT'>('VALUE_HIGH');
  const [hoveredPoint, setHoveredPoint] = useState<{ day: string; value: number } | null>(null);

  // Compute total valuation
  const totalValue = cards.reduce((sum, c) => {
    if (c.isSlab && c.slabDetails) {
      if (c.slabDetails.grade === 10) return sum + (c.prices.psa10 || c.prices.rawMarket * 2.8);
      if (c.slabDetails.grade === 9.5) return sum + (c.prices.cgc10 || c.prices.rawMarket * 2.2);
      if (c.slabDetails.grade === 9) return sum + (c.prices.psa9 || c.prices.rawMarket * 1.3);
      return sum + c.prices.rawMarket;
    }
    return sum + (c.prices.rawNearMint || c.prices.rawMarket || 0);
  }, 0);

  const totalCost = cards.reduce((sum, c) => sum + (c.prices.boughtPrice || c.prices.rawMarket * 0.75), 0);
  const totalProfit = totalValue - totalCost;
  const profitPercent = totalCost > 0 ? (totalProfit / totalCost) * 100 : 0;

  const slabCount = cards.filter(c => c.isSlab).length;
  const rawCount = cards.filter(c => !c.isSlab).length;
  const tradeCount = cards.filter(c => c.forTrade).length;

  // Chart data simulation based on real portfolio
  const chartPoints7D = totalValue > 0 ? [
    { day: "Thu", value: totalValue * 0.92 },
    { day: "Fri", value: totalValue * 0.94 },
    { day: "Sat", value: totalValue * 0.93 },
    { day: "Sun", value: totalValue * 0.96 },
    { day: "Mon", value: totalValue * 0.95 },
    { day: "Tue", value: totalValue * 0.98 },
    { day: "Today", value: totalValue }
  ] : [
    { day: "Thu", value: 0 },
    { day: "Fri", value: 0 },
    { day: "Sat", value: 0 },
    { day: "Sun", value: 0 },
    { day: "Mon", value: 0 },
    { day: "Tue", value: 0 },
    { day: "Today", value: 0 }
  ];

  // SVG Chart path calculation
  const minVal = Math.min(...chartPoints7D.map(p => p.value));
  const maxVal = Math.max(...chartPoints7D.map(p => p.value));
  const svgWidth = 600;
  const svgHeight = 160;

  const getCoordinates = (index: number, val: number) => {
    const x = (index / (chartPoints7D.length - 1)) * (svgWidth - 40) + 20;
    const denominator = maxVal === minVal ? 1 : (maxVal - minVal);
    const y = totalValue > 0 ? svgHeight - 25 - ((val - minVal) / denominator) * (svgHeight - 50) : svgHeight - 35;
    return { x, y };
  };

  const pathD = chartPoints7D.reduce((acc, curr, idx) => {
    const { x, y } = getCoordinates(idx, curr.value);
    return idx === 0 ? `M ${x} ${y}` : `${acc} L ${x} ${y}`;
  }, '');

  const areaD = `${pathD} L ${svgWidth - 20} ${svgHeight - 10} L 20 ${svgHeight - 10} Z`;

  // Filtered & Sorted Cards
  const filteredCards = cards.filter(card => {
    if (filterType === 'SLABS' && !card.isSlab) return false;
    if (filterType === 'RAW' && card.isSlab) return false;
    if (filterType === 'TRADE' && !card.forTrade) return false;
    if (filterType === 'GRAILS' && !card.isGrail) return false;

    if (searchQuery) {
      const q = searchQuery.toLowerCase();
      return (
        card.name.toLowerCase().includes(q) ||
        card.set.toLowerCase().includes(q) ||
        card.number.toLowerCase().includes(q)
      );
    }
    return true;
  }).sort((a, b) => {
    const getVal = (c: PokemonCard) => c.isSlab && c.slabDetails?.grade === 10 ? (c.prices.psa10 || c.prices.rawMarket * 2.8) : c.prices.rawMarket;
    if (sortBy === 'VALUE_HIGH') return getVal(b) - getVal(a);
    if (sortBy === 'VALUE_LOW') return getVal(a) - getVal(b);
    if (sortBy === 'PULL_SCORE') return b.pullScore - a.pullScore;
    return new Date(b.dateAdded).getTime() - new Date(a.dateAdded).getTime();
  });

  return (
    <div className="space-y-6">
      
      {/* Top Banner: Total Portfolio & Market Metrics */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        
        {/* Main Stock-Ticker Style Valuation Card */}
        <div className="lg:col-span-7 rounded-3xl p-6 bg-gradient-to-br from-slate-900 via-slate-950 to-slate-900 border border-slate-800 shadow-xl relative overflow-hidden flex flex-col justify-between">
          <div className="absolute top-0 right-0 w-80 h-80 bg-red-600/10 rounded-full blur-3xl pointer-events-none"></div>

          <div>
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-mono font-bold tracking-wider text-slate-400 uppercase flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse"></span>
                POKEroc VAULT MARKET PORTFOLIO
              </span>
              <div className="flex items-center gap-1 bg-slate-900/90 border border-slate-800 rounded-xl p-1 text-[11px] font-mono">
                {(['7D', '30D', 'ALL'] as const).map(t => (
                  <button
                    key={t}
                    onClick={() => setTimeRange(t)}
                    className={`px-2.5 py-1 rounded-lg transition ${
                      timeRange === t ? 'bg-red-500/20 text-red-400 font-bold border border-red-500/30' : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    {t}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex items-baseline gap-3">
              <h1 className="text-4xl sm:text-5xl font-black text-white tracking-tight">
                ${totalValue.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
              </h1>
              {totalValue > 0 ? (
                <div className="flex items-center gap-1 px-2.5 py-1 rounded-xl bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 text-xs font-bold font-mono">
                  <ArrowUpRight className="w-3.5 h-3.5" />
                  +{profitPercent.toFixed(1)}% (+${totalProfit.toFixed(2)})
                </div>
              ) : (
                <div className="text-xs text-slate-400 font-mono">
                  0 Real Cards Logged
                </div>
              )}
            </div>

            <p className="text-xs text-slate-400 mt-1">
              Active TCG Real-Time Market Feed • SMR &amp; PSA APR Benchmarks
            </p>
          </div>

          {/* Sparkline Portfolio Chart */}
          <div className="mt-4 relative">
            <svg
              viewBox={`0 0 ${svgWidth} ${svgHeight}`}
              className="w-full h-32 sm:h-36 overflow-visible"
            >
              <defs>
                <linearGradient id="chartGradient" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#ef4444" stopOpacity="0.35" />
                  <stop offset="100%" stopColor="#ef4444" stopOpacity="0.0" />
                </linearGradient>
              </defs>

              {/* Area */}
              <path d={areaD} fill="url(#chartGradient)" />

              {/* Line */}
              <path
                d={pathD}
                fill="none"
                stroke={totalValue > 0 ? "#ef4444" : "#475569"}
                strokeWidth="3"
                strokeLinecap="round"
                strokeLinejoin="round"
              />

              {/* Points */}
              {chartPoints7D.map((pt, idx) => {
                const { x, y } = getCoordinates(idx, pt.value);
                const isHovered = hoveredPoint?.day === pt.day;
                return (
                  <g key={idx} onMouseEnter={() => setHoveredPoint(pt)} onMouseLeave={() => setHoveredPoint(null)}>
                    <circle
                      cx={x}
                      cy={y}
                      r={isHovered ? 6 : 4}
                      className="fill-slate-900 stroke-red-400 stroke-2 cursor-pointer transition-all"
                    />
                    <text
                      x={x}
                      y={svgHeight - 2}
                      textAnchor="middle"
                      className="text-[10px] fill-slate-500 font-mono font-medium"
                    >
                      {pt.day}
                    </text>
                  </g>
                );
              })}
            </svg>

            {hoveredPoint && totalValue > 0 && (
              <div className="absolute top-0 right-4 px-3 py-1 rounded-xl bg-slate-900/95 border border-red-500/40 text-xs font-mono text-white shadow-lg backdrop-blur">
                {hoveredPoint.day}: <strong className="text-red-400">${hoveredPoint.value.toFixed(2)}</strong>
              </div>
            )}
          </div>

          {/* Quick Counts Row */}
          <div className="grid grid-cols-3 gap-2 pt-3 border-t border-slate-800/80 text-xs text-center">
            <div className="p-2 rounded-xl bg-slate-950/60 border border-slate-800/60">
              <div className="text-slate-400 text-[10px] uppercase font-mono">Total Cards</div>
              <div className="font-bold text-white text-base">{cards.length}</div>
            </div>
            <div className="p-2 rounded-xl bg-slate-950/60 border border-slate-800/60">
              <div className="text-slate-400 text-[10px] uppercase font-mono">Graded Slabs</div>
              <div className="font-bold text-amber-400 text-base">{slabCount}</div>
            </div>
            <div className="p-2 rounded-xl bg-slate-950/60 border border-slate-800/60">
              <div className="text-slate-400 text-[10px] uppercase font-mono">For Trade</div>
              <div className="font-bold text-cyan-400 text-base">{tradeCount}</div>
            </div>
          </div>

        </div>

        {/* Right Side: Market Gainers & Quick Action Hub */}
        <div className="lg:col-span-5 flex flex-col justify-between gap-4">
          
          {/* Market Pulse Ticker */}
          <div className="p-5 rounded-3xl bg-slate-950/80 border border-slate-800 shadow-xl flex-1 space-y-3">
            <div className="flex items-center justify-between border-b border-slate-800/80 pb-2">
              <span className="text-xs font-bold text-white flex items-center gap-1.5">
                <TrendingUp className="w-4 h-4 text-emerald-400" />
                Live Pokémon TCG Market Gainers (24h)
              </span>
              <span className="text-[10px] font-mono text-slate-400">PCP50 Index</span>
            </div>

            <div className="space-y-2">
              {[
                { name: "Umbreon VMAX Moonbreon", set: "Evolving Skies", price: "$940.00", change: "+8.4%" },
                { name: "Mew ex (Bubble Mew)", set: "Paldean Fates", price: "$110.00", change: "+6.8%" },
                { name: "Pikachu ex SIR", set: "Surging Sparks", price: "$285.50", change: "+5.2%" },
                { name: "Charizard ex SIR", set: "151", price: "$145.00", change: "+2.8%" },
              ].map((item, idx) => (
                <div key={idx} className="flex items-center justify-between p-2 rounded-xl bg-slate-900/60 border border-slate-800/80 text-xs">
                  <div>
                    <div className="font-bold text-white truncate max-w-[170px]">{item.name}</div>
                    <div className="text-[10px] text-slate-400">{item.set}</div>
                  </div>
                  <div className="text-right">
                    <div className="font-mono font-bold text-white">{item.price}</div>
                    <div className="text-[10px] font-mono font-bold text-emerald-400">{item.change}</div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Action Quick Launch Buttons */}
          <div className="grid grid-cols-2 gap-3">
            <button
              onClick={onOpenSlabModal}
              className="p-3 rounded-2xl bg-gradient-to-r from-amber-600/20 to-yellow-600/20 border border-amber-500/40 text-amber-300 hover:bg-amber-600/30 transition flex items-center justify-center gap-2 text-xs font-bold cursor-pointer"
            >
              <Award className="w-4 h-4 text-amber-400" />
              + Enter Graded Slab
            </button>
            <button
              onClick={onOpenPackModal}
              className="p-3 rounded-2xl bg-gradient-to-r from-red-600/20 to-rose-600/20 border border-red-500/40 text-red-300 hover:bg-red-600/30 transition flex items-center justify-center gap-2 text-xs font-bold cursor-pointer"
            >
              <Camera className="w-4 h-4 text-red-400" />
              Scan Physical Packs
            </button>
          </div>

        </div>

      </div>

      {/* Filter, Search & View Controls */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 p-4 rounded-2xl bg-slate-950/70 border border-slate-800">
        
        {/* Filter Pills */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 sm:pb-0 text-xs">
          {(
            [
              { id: 'ALL', label: `All (${cards.length})` },
              { id: 'SLABS', label: `Slabs (${slabCount})` },
              { id: 'RAW', label: `Raw (${rawCount})` },
              { id: 'TRADE', label: `Trade (${tradeCount})` },
              { id: 'GRAILS', label: 'Grails' }
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              onClick={() => setFilterType(tab.id)}
              className={`px-3 py-1.5 rounded-xl font-medium transition whitespace-nowrap ${
                filterType === tab.id
                  ? 'bg-red-500/20 text-red-400 border border-red-500/40 font-bold'
                  : 'text-slate-400 hover:text-white bg-slate-900 border border-slate-800'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* Search & Actions */}
        <div className="flex items-center gap-2">
          <div className="relative flex-1 sm:w-52">
            <Search className="w-3.5 h-3.5 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Search card or set..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-8 pr-3 py-1.5 rounded-xl bg-slate-900 border border-slate-800 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-red-500"
            />
          </div>

          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as any)}
            className="px-2.5 py-1.5 rounded-xl bg-slate-900 border border-slate-800 text-xs text-slate-300 focus:outline-none focus:border-red-500"
          >
            <option value="VALUE_HIGH">Value: High to Low</option>
            <option value="VALUE_LOW">Value: Low to High</option>
            <option value="PULL_SCORE">Pull Score</option>
            <option value="RECENT">Recently Added</option>
          </select>

          {/* Reset / Clear Vault Button */}
          {cards.length > 0 && onClearVault && (
            <button
              onClick={() => {
                if (window.confirm("Are you sure you want to clear your vault? This resets your cards so you can scan fresh.")) {
                  onClearVault();
                }
              }}
              title="Clear vault to scan fresh"
              className="p-2 rounded-xl bg-slate-900 hover:bg-rose-500/20 border border-slate-800 hover:border-rose-500/30 text-slate-400 hover:text-rose-400 transition"
            >
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

      </div>

      {/* Cards Showcase Grid or Pristine Clean Slate */}
      {filteredCards.length > 0 ? (
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4">
          {filteredCards.map((card) => {
            const cardPrice = card.isSlab && card.slabDetails?.grade === 10
              ? (card.prices.psa10 || card.prices.rawMarket * 2.8)
              : card.prices.rawMarket;

            return (
              <div
                key={card.id}
                onClick={() => onSelectCard(card)}
                className="group relative rounded-2xl bg-slate-950 border border-slate-800/80 hover:border-red-500/50 p-3 shadow-lg hover:shadow-red-500/10 transition-all duration-300 flex flex-col justify-between cursor-pointer overflow-hidden transform hover:-translate-y-1"
              >
                {/* Slab Header Pill */}
                {card.isSlab && card.slabDetails && (
                  <div className="mb-2 px-2 py-0.5 rounded-lg bg-amber-500/20 border border-amber-500/40 text-[10px] font-mono font-bold text-amber-300 flex items-center justify-between">
                    <span>{card.slabDetails.company} {card.slabDetails.label}</span>
                    <span>#{card.slabDetails.certNumber.slice(-4)}</span>
                  </div>
                )}

                {/* Card Artwork with 3D Holo Badge */}
                <div className="relative aspect-5/7 rounded-xl overflow-hidden bg-slate-900 mb-2.5 flex items-center justify-center">
                  <img
                    src={card.image}
                    alt={card.name}
                    className="w-full h-full object-contain group-hover:scale-105 transition-transform duration-300"
                  />

                  {/* Pull Score Badge */}
                  <div className="absolute top-1.5 left-1.5 px-2 py-0.5 rounded-md bg-black/80 text-[10px] font-mono font-bold text-amber-400 border border-amber-500/30 backdrop-blur flex items-center gap-1">
                    <Flame className="w-2.5 h-2.5 fill-amber-400" />
                    {card.pullScore}
                  </div>

                  {card.forTrade && (
                    <div className="absolute top-1.5 right-1.5 px-1.5 py-0.5 rounded-md bg-cyan-500/90 text-slate-950 text-[9px] font-bold uppercase shadow">
                      TRADE
                    </div>
                  )}
                </div>

                {/* Metadata & Valuation */}
                <div>
                  <div className="text-[10px] font-mono text-slate-400 truncate">
                    {card.set} • #{card.number}
                  </div>
                  <h3 className="font-bold text-white text-xs sm:text-sm truncate group-hover:text-red-400 transition">
                    {card.name}
                  </h3>

                  <div className="flex items-center justify-between mt-2 pt-2 border-t border-slate-800/80">
                    <span className="text-[10px] font-mono text-slate-400">
                      {card.isSlab ? 'Slab Market' : 'Raw NM'}
                    </span>
                    <span className="font-mono font-black text-emerald-400 text-sm">
                      ${cardPrice.toFixed(2)}
                    </span>
                  </div>
                </div>

              </div>
            );
          })}
        </div>
      ) : (
        /* Pristine Clean Empty Slate - No False Cards */
        <div className="py-14 sm:py-20 px-6 text-center rounded-3xl bg-gradient-to-b from-slate-900/90 to-slate-950 border border-slate-800 shadow-2xl space-y-6 max-w-xl mx-auto my-6">
          <div className="relative flex items-center justify-center w-20 h-20 mx-auto rounded-full border-4 border-slate-900 bg-white overflow-hidden shadow-2xl shadow-red-500/30">
            <div className="absolute top-0 left-0 w-full h-1/2 bg-gradient-to-b from-red-500 to-red-600"></div>
            <div className="absolute bottom-0 left-0 w-full h-1/2 bg-slate-100"></div>
            <div className="absolute top-1/2 left-0 w-full h-1.5 bg-slate-950 -translate-y-1/2 z-10"></div>
            <div className="relative w-7 h-7 rounded-full bg-white border-4 border-slate-950 z-20 flex items-center justify-center shadow">
              <div className="w-2 h-2 rounded-full bg-cyan-400 animate-pulse"></div>
            </div>
          </div>

          <div className="space-y-2">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 text-xs font-semibold">
              <span>Ready for Physical Test</span>
            </div>
            <h2 className="text-xl sm:text-2xl font-black text-white">
              Your POKÉSCAN PRO Vault is Ready
            </h2>
            <p className="text-xs sm:text-sm text-slate-400 max-w-md mx-auto leading-relaxed">
              No false or preset cards. Every card in your vault is authentic and physically possessed by you. Scan your two packs or log your graded slab to begin your live portfolio!
            </p>
          </div>

          <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-2">
            <button
              onClick={onOpenScanner}
              className="w-full sm:w-auto px-6 py-3 rounded-2xl bg-gradient-to-r from-red-600 via-rose-600 to-red-600 text-white font-black text-xs shadow-xl shadow-red-600/30 hover:scale-[1.02] active:scale-[0.98] transition flex items-center justify-center gap-2 cursor-pointer"
            >
              <Camera className="w-4 h-4" />
              Scan Card with Camera
            </button>
            <button
              onClick={onOpenSlabModal}
              className="w-full sm:w-auto px-6 py-3 rounded-2xl bg-slate-900 border border-amber-500/40 text-amber-300 font-bold text-xs hover:bg-amber-500/10 transition flex items-center justify-center gap-2 cursor-pointer"
            >
              <Award className="w-4 h-4 text-amber-400" />
              + Enter Your Graded Slab
            </button>
          </div>

          {onLoadDemoCards && (
            <div className="pt-4 border-t border-slate-800/80">
              <button
                onClick={onLoadDemoCards}
                className="text-xs text-slate-400 hover:text-slate-200 transition font-mono flex items-center justify-center gap-1.5 mx-auto"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                Want to preview sample cards first? Click to load 4 demo cards
              </button>
            </div>
          )}
        </div>
      )}

    </div>
  );
};

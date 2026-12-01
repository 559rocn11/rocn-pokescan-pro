import React, { useState } from 'react';
import { ArrowLeftRight, Check, Share2, Plus, Trash2, ShieldCheck, Sparkles, Copy, CheckCheck, MessageSquare } from 'lucide-react';
import { PokemonCard } from '../types/pokemon';
import { evaluateTrade } from '../utils/trade';
import { KNOWN_POKEMON_CARDS } from '../data/pokemonConstants';

interface TradeBinderProps {
  myCards: PokemonCard[];
  onSelectCardDetail: (card: PokemonCard) => void;
}

export const TradeBinder: React.FC<TradeBinderProps> = ({
  myCards,
  onSelectCardDetail
}) => {
  const [activeTab, setActiveTab] = useState<'BINDER' | 'TRADE_MACHINE'>('BINDER');
  const [selectedMyCardIds, setSelectedMyCardIds] = useState<string[]>([]);
  
  // Friend side of the trade
  const [friendOfferCards, setFriendOfferCards] = useState<Array<{ id: string; name: string; price: number; set: string }>>([
    { id: "f-1", name: "Giratina VSTAR GG69", price: 165.00, set: "Crown Zenith" }
  ]);
  const [friendCardInputName, setFriendCardInputName] = useState<string>('');
  const [friendCardInputPrice, setFriendCardInputPrice] = useState<string>('');
  const [copiedLink, setCopiedLink] = useState<boolean>(false);

  // Cards marked for trade
  const tradeableCards = myCards.filter(c => c.forTrade);

  // Compute trade machine values
  const myOfferedCards = myCards.filter(c => selectedMyCardIds.includes(c.id));
  const myTotalValue = myOfferedCards.reduce((sum, c) => sum + (c.prices.rawNearMint || c.prices.rawMarket || 0), 0);
  const friendTotalValue = friendOfferCards.reduce((sum, c) => sum + c.price, 0);

  const tradeVerdict = evaluateTrade(myTotalValue, friendTotalValue);

  const handleToggleMyCard = (id: string) => {
    if (selectedMyCardIds.includes(id)) {
      setSelectedMyCardIds(selectedMyCardIds.filter(cId => cId !== id));
    } else {
      setSelectedMyCardIds([...selectedMyCardIds, id]);
    }
  };

  const handleAddFriendCard = (e: React.FormEvent) => {
    e.preventDefault();
    if (!friendCardInputName || !friendCardInputPrice) return;
    setFriendOfferCards([
      ...friendOfferCards,
      {
        id: `friend-c-${Date.now()}`,
        name: friendCardInputName,
        price: parseFloat(friendCardInputPrice) || 20,
        set: "Trade Proposal"
      }
    ]);
    setFriendCardInputName('');
    setFriendCardInputPrice('');
  };

  const handleAddPresetToFriend = (preset: typeof KNOWN_POKEMON_CARDS[0]) => {
    setFriendOfferCards([
      ...friendOfferCards,
      {
        id: `friend-preset-${Date.now()}`,
        name: preset.name,
        price: preset.prices.rawMarket,
        set: preset.set
      }
    ]);
  };

  const handleCopyShareLink = () => {
    const url = window.location.href.split('?')[0] + '?view=trade-binder';
    navigator.clipboard.writeText(url);
    setCopiedLink(true);
    setTimeout(() => setCopiedLink(false), 2000);
  };

  return (
    <div className="space-y-6">
      
      {/* Header Bar with Mode Switcher */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 p-5 rounded-3xl bg-slate-950/80 border border-slate-800 shadow-xl">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-cyan-500/20 text-cyan-400 border border-cyan-500/30">
              Friend Trade Mode
            </span>
            <span className="text-xs text-slate-400 font-mono">
              {tradeableCards.length} Cards Available to Trade
            </span>
          </div>
          <h2 className="text-2xl font-black text-white">Social Trade Hub &amp; Negotiator</h2>
          <p className="text-xs text-slate-400">Show friends your trade binder or calculate 2-sided trade fairness</p>
        </div>

        <div className="flex items-center gap-2 w-full sm:w-auto">
          <div className="flex bg-slate-900 border border-slate-800 rounded-2xl p-1 text-xs font-semibold">
            <button
              onClick={() => setActiveTab('BINDER')}
              className={`px-4 py-2 rounded-xl transition ${
                activeTab === 'BINDER' ? 'bg-cyan-500/20 text-cyan-300 font-bold border border-cyan-500/30' : 'text-slate-400 hover:text-white'
              }`}
            >
              Trade Binder View
            </button>
            <button
              onClick={() => setActiveTab('TRADE_MACHINE')}
              className={`px-4 py-2 rounded-xl transition flex items-center gap-1.5 ${
                activeTab === 'TRADE_MACHINE' ? 'bg-red-500/20 text-red-400 font-bold border border-red-500/30' : 'text-slate-400 hover:text-white'
              }`}
            >
              <ArrowLeftRight className="w-3.5 h-3.5" />
              2-Sided Trade Calculator
            </button>
          </div>

          <button
            onClick={handleCopyShareLink}
            className="p-2.5 rounded-2xl bg-slate-900 border border-slate-800 hover:border-slate-700 text-slate-300 text-xs font-bold flex items-center gap-1.5 transition"
            title="Copy shareable trade binder link"
          >
            {copiedLink ? <CheckCheck className="w-4 h-4 text-emerald-400" /> : <Share2 className="w-4 h-4" />}
            <span className="hidden md:inline">{copiedLink ? 'Copied!' : 'Share Binder'}</span>
          </button>
        </div>
      </div>

      {activeTab === 'BINDER' ? (
        /* Trade Binder Gallery */
        <div className="space-y-4">
          <div className="p-4 rounded-2xl bg-cyan-950/20 border border-cyan-500/20 flex items-center justify-between text-xs">
            <span className="text-cyan-300 font-medium">
              💡 Friends can see all cards below marked as available for trade. Click on any card to view detailed centering &amp; market price!
            </span>
            <button
              onClick={() => setActiveTab('TRADE_MACHINE')}
              className="text-cyan-400 hover:text-cyan-300 font-bold underline flex items-center gap-1"
            >
              Open Trade Calculator <ArrowLeftRight className="w-3 h-3" />
            </button>
          </div>

          {tradeableCards.length > 0 ? (
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4">
              {tradeableCards.map((card) => (
                <div
                  key={card.id}
                  onClick={() => onSelectCardDetail(card)}
                  className="rounded-2xl bg-slate-950 border border-slate-800 p-3 hover:border-cyan-500/50 transition cursor-pointer group flex flex-col justify-between"
                >
                  <div className="relative aspect-5/7 rounded-xl overflow-hidden bg-slate-900 mb-2 flex items-center justify-center">
                    <img
                      src={card.image}
                      alt={card.name}
                      className="w-full h-full object-contain group-hover:scale-105 transition duration-300"
                    />
                    <div className="absolute top-2 right-2 px-2 py-0.5 rounded bg-cyan-500 text-slate-950 font-black text-[9px] uppercase shadow">
                      FOR TRADE
                    </div>
                  </div>

                  <div>
                    <div className="text-[10px] font-mono text-slate-400 truncate">{card.set}</div>
                    <div className="font-bold text-white text-xs truncate group-hover:text-cyan-400">{card.name}</div>
                    <div className="flex items-center justify-between mt-2 pt-2 border-t border-slate-800/80">
                      <span className="text-[10px] text-slate-400 font-mono">{card.condition}</span>
                      <span className="font-mono font-bold text-emerald-400 text-xs">${card.prices.rawMarket.toFixed(2)}</span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="py-16 text-center rounded-3xl bg-slate-950/60 border border-slate-800 space-y-2">
              <p className="text-slate-400 text-sm">No cards currently marked as "Available for Trade".</p>
              <p className="text-xs text-slate-500">Go to your collection, click on any card, and toggle "Mark Available for Trade"!</p>
            </div>
          )}
        </div>
      ) : (
        /* 2-Sided Trade Machine */
        <div className="space-y-6">
          
          {/* Fairness Verdict Banner */}
          <div className={`p-5 rounded-3xl border ${tradeVerdict.badgeClass} flex flex-col sm:flex-row items-center justify-between gap-4 backdrop-blur shadow-xl`}>
            <div>
              <div className="text-[10px] font-mono font-bold uppercase tracking-wider opacity-80 mb-0.5">
                Trade Agreement Meter
              </div>
              <h3 className="text-2xl font-black">{tradeVerdict.fairnessLabel}</h3>
              <p className="text-xs mt-1 max-w-xl opacity-90">{tradeVerdict.suggestion}</p>
            </div>

            <div className="flex items-center gap-6 font-mono text-center">
              <div>
                <div className="text-[10px] uppercase opacity-75">Your Side</div>
                <div className="text-xl font-black text-white">${tradeVerdict.myTotal.toFixed(2)}</div>
              </div>
              <div className="text-sm font-bold opacity-60">VS</div>
              <div>
                <div className="text-[10px] uppercase opacity-75">Friend's Side</div>
                <div className="text-xl font-black text-white">${tradeVerdict.friendTotal.toFixed(2)}</div>
              </div>
            </div>
          </div>

          {/* Two Columns: My Cards Offer vs Friend's Cards Offer */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            
            {/* Left Column: Your Cards */}
            <div className="p-5 rounded-3xl bg-slate-950/80 border border-slate-800 space-y-4">
              <div className="flex items-center justify-between border-b border-slate-800 pb-2">
                <div>
                  <h4 className="font-bold text-white text-sm">Your Trade Offer</h4>
                  <p className="text-[11px] text-slate-400">Select cards from your collection</p>
                </div>
                <div className="font-mono font-bold text-cyan-400 text-base">
                  ${myTotalValue.toFixed(2)}
                </div>
              </div>

              {/* Cards list */}
              <div className="space-y-2 max-h-80 overflow-y-auto pr-1">
                {myCards.map((card) => {
                  const isSelected = selectedMyCardIds.includes(card.id);
                  return (
                    <div
                      key={card.id}
                      onClick={() => handleToggleMyCard(card.id)}
                      className={`p-2.5 rounded-xl border flex items-center justify-between cursor-pointer transition ${
                        isSelected
                          ? 'bg-cyan-500/10 border-cyan-500/60 ring-1 ring-cyan-500/30'
                          : 'bg-slate-900/60 border-slate-800 hover:border-slate-700'
                      }`}
                    >
                      <div className="flex items-center gap-3">
                        <div className={`w-5 h-5 rounded-lg border flex items-center justify-center text-xs ${
                          isSelected ? 'bg-cyan-500 border-cyan-500 text-slate-950 font-bold' : 'border-slate-700'
                        }`}>
                          {isSelected && <Check className="w-3.5 h-3.5" />}
                        </div>
                        <img src={card.image} alt={card.name} className="w-8 h-11 object-contain rounded" />
                        <div>
                          <div className="font-bold text-white text-xs truncate max-w-[140px] sm:max-w-[200px]">
                            {card.name}
                          </div>
                          <div className="text-[10px] text-slate-400 font-mono">
                            {card.set} • {card.condition}
                          </div>
                        </div>
                      </div>

                      <div className="font-mono font-bold text-emerald-400 text-xs">
                        ${card.prices.rawMarket.toFixed(2)}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Right Column: Friend's Cards Offer */}
            <div className="p-5 rounded-3xl bg-slate-950/80 border border-slate-800 space-y-4">
              <div className="flex items-center justify-between border-b border-slate-800 pb-2">
                <div>
                  <h4 className="font-bold text-white text-sm">Friend's Trade Offer</h4>
                  <p className="text-[11px] text-slate-400">What your friend is offering in exchange</p>
                </div>
                <div className="font-mono font-bold text-amber-400 text-base">
                  ${friendTotalValue.toFixed(2)}
                </div>
              </div>

              {/* Friend's cards list */}
              <div className="space-y-2 max-h-48 overflow-y-auto pr-1">
                {friendOfferCards.length > 0 ? (
                  friendOfferCards.map((c) => (
                    <div
                      key={c.id}
                      className="p-2.5 rounded-xl bg-slate-900 border border-slate-800 flex items-center justify-between text-xs"
                    >
                      <div>
                        <div className="font-bold text-white">{c.name}</div>
                        <div className="text-[10px] text-slate-400 font-mono">{c.set}</div>
                      </div>
                      <div className="flex items-center gap-3">
                        <span className="font-mono font-bold text-amber-400">${c.price.toFixed(2)}</span>
                        <button
                          onClick={() => setFriendOfferCards(friendOfferCards.filter(item => item.id !== c.id))}
                          className="text-slate-500 hover:text-rose-400 transition"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  ))
                ) : (
                  <p className="text-xs text-slate-500 text-center py-4">No cards added to friend's offer yet.</p>
                )}
              </div>

              {/* Add custom friend card form */}
              <form onSubmit={handleAddFriendCard} className="space-y-2 pt-2 border-t border-slate-800">
                <span className="text-xs font-semibold text-slate-300 block">Add Friend's Card to Deal:</span>
                <div className="grid grid-cols-5 gap-2">
                  <input
                    type="text"
                    placeholder="Card Name (e.g. Mew ex)"
                    value={friendCardInputName}
                    onChange={(e) => setFriendCardInputName(e.target.value)}
                    className="col-span-3 px-3 py-1.5 rounded-xl bg-slate-900 border border-slate-800 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-cyan-500"
                  />
                  <input
                    type="number"
                    placeholder="Val ($)"
                    value={friendCardInputPrice}
                    onChange={(e) => setFriendCardInputPrice(e.target.value)}
                    className="col-span-2 px-3 py-1.5 rounded-xl bg-slate-900 border border-slate-800 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-cyan-500"
                  />
                </div>
                <button
                  type="submit"
                  className="w-full py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-white font-bold text-xs transition cursor-pointer flex items-center justify-center gap-1.5"
                >
                  <Plus className="w-3.5 h-3.5" />
                  Add to Friend's Side
                </button>
              </form>

              {/* Quick Pick Presets */}
              <div>
                <span className="text-[10px] font-mono text-slate-400 block mb-1 uppercase">
                  Quick Add Notable Cards to Friend's Side:
                </span>
                <div className="flex flex-wrap gap-1.5">
                  {KNOWN_POKEMON_CARDS.slice(0, 4).map((preset) => (
                    <button
                      key={preset.id}
                      onClick={() => handleAddPresetToFriend(preset)}
                      className="px-2 py-1 rounded-lg bg-slate-900 border border-slate-800 text-[10px] text-slate-300 hover:text-white hover:border-slate-700 font-mono transition"
                    >
                      + {preset.name} (${preset.prices.rawMarket})
                    </button>
                  ))}
                </div>
              </div>

            </div>

          </div>

        </div>
      )}

    </div>
  );
};

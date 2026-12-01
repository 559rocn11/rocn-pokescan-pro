/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { Navbar } from './components/Navbar';
import { PortfolioDashboard } from './components/PortfolioDashboard';
import { GradingCalculator } from './components/GradingCalculator';
import { PokeballScanner } from './components/PokeballScanner';
import { SlabVaultModal } from './components/SlabVaultModal';
import { LivePackScannerModal } from './components/LivePackScannerModal';
import { CardDetailModal } from './components/CardDetailModal';
import { UserProfileModal } from './components/UserProfileModal';
import { SettingsModal } from './components/SettingsModal';
import { loadByokKeys } from './utils/byok';
import { PokemonCard, UserProfile } from './types/pokemon';
import { INITIAL_VAULT_CARDS, INITIAL_USER_PROFILES } from './data/initialData';

export default function App() {
  // Persistent collection storage - Starts EMPTY by default so user has zero false/preset cards!
  const [cards, setCards] = useState<PokemonCard[]>(() => {
    try {
      const saved = localStorage.getItem('pokeroc_cards_vault');
      // If user has saved cards in pokeroc_cards_vault, use them; otherwise start with clean empty vault
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  const [currentProfile, setCurrentProfile] = useState<UserProfile>(() => {
    try {
      const saved = localStorage.getItem('pokeroc_user_profile');
      if (saved) return JSON.parse(saved);
      return {
        id: "pokeroc-master",
        username: "POKEroc Master",
        handle: "pokeroc",
        avatar: "https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?w=120&auto=format&fit=crop&q=80",
        bio: "POKEroc Collector. Physical pack pulls and certified slabs.",
        level: 50,
        badges: ["POKEroc Founder", "Physical Collector", "Slab Vault King"],
        wishlist: [],
        totalScans: 0,
        joinedDate: new Date().toISOString().split('T')[0]
      };
    } catch {
      return INITIAL_USER_PROFILES[0];
    }
  });

  const [currentTab, setCurrentTab] = useState<'PORTFOLIO' | 'PACKS' | 'GRADING'>('PORTFOLIO');
  const [isScannerOpen, setIsScannerOpen] = useState<boolean>(false);
  const [isSlabModalOpen, setIsSlabModalOpen] = useState<boolean>(false);
  const [isPackModalOpen, setIsPackModalOpen] = useState<boolean>(false);
  const [isProfileModalOpen, setIsProfileModalOpen] = useState<boolean>(false);
  const [selectedCardForDetail, setSelectedCardForDetail] = useState<PokemonCard | null>(null);
  const [isSettingsOpen, setIsSettingsOpen] = useState<boolean>(false);
  const [byokCount, setByokCount] = useState<number>(() => Object.keys(loadByokKeys()).length);
  const refreshByokCount = () => setByokCount(Object.keys(loadByokKeys()).length);

  // Sync to local storage
  useEffect(() => {
    try {
      localStorage.setItem('pokeroc_cards_vault', JSON.stringify(cards));
    } catch (e) {
      console.warn("Storage sync failed:", e);
    }
  }, [cards]);

  useEffect(() => {
    try {
      localStorage.setItem('pokeroc_user_profile', JSON.stringify(currentProfile));
    } catch (e) {
      console.warn("Profile storage sync failed:", e);
    }
  }, [currentProfile]);

  // Total valuation calculation
  const totalVaultValue = cards.reduce((sum, c) => {
    if (c.isSlab && c.slabDetails) {
      if (c.slabDetails.grade === 10) return sum + (c.prices.psa10 || c.prices.rawMarket * 2.8);
      if (c.slabDetails.grade === 9.5) return sum + (c.prices.cgc10 || c.prices.rawMarket * 2.2);
      if (c.slabDetails.grade === 9) return sum + (c.prices.psa9 || c.prices.rawMarket * 1.3);
      return sum + c.prices.rawMarket;
    }
    return sum + (c.prices.rawNearMint || c.prices.rawMarket || 0);
  }, 0);

  // Card Actions
  const handleAddCard = (newCard: PokemonCard) => {
    setCards(prev => [newCard, ...prev]);
    setCurrentProfile(prev => ({ ...prev, totalScans: prev.totalScans + 1 }));
  };

  const handleToggleTrade = (cardId: string) => {
    setCards(prev => prev.map(c => c.id === cardId ? { ...c, forTrade: !c.forTrade } : c));
    if (selectedCardForDetail?.id === cardId) {
      setSelectedCardForDetail(prev => prev ? { ...prev, forTrade: !prev.forTrade } : null);
    }
  };

  const handleDeleteCard = (cardId: string) => {
    setCards(prev => prev.filter(c => c.id !== cardId));
    setSelectedCardForDetail(null);
  };

  const handleClearVault = () => {
    setCards([]);
    localStorage.removeItem('pokeroc_cards_vault');
  };

  const handleLoadDemoCards = () => {
    setCards(INITIAL_VAULT_CARDS);
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col font-sans selection:bg-red-500 selection:text-white pb-20 md:pb-6">
      
      {/* Navigation Bar */}
      <Navbar
        currentTab={currentTab}
        onChangeTab={setCurrentTab}
        onOpenScanner={() => setIsScannerOpen(true)}
        onOpenSlabModal={() => setIsSlabModalOpen(true)}
        onOpenPackModal={() => setIsPackModalOpen(true)}
        onOpenProfile={() => setIsProfileModalOpen(true)}
        onOpenSettings={() => setIsSettingsOpen(true)}
        hasKeys={byokCount > 0}
        profile={currentProfile}
        totalVaultValue={totalVaultValue}
      />

      {/* Main Container */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-3 sm:px-6 py-4 sm:py-6">
        {currentTab === 'PORTFOLIO' && (
          <PortfolioDashboard
            cards={cards}
            onSelectCard={setSelectedCardForDetail}
            onOpenScanner={() => setIsScannerOpen(true)}
            onOpenSlabModal={() => setIsSlabModalOpen(true)}
            onOpenPackModal={() => setIsPackModalOpen(true)}
            onClearVault={handleClearVault}
            onLoadDemoCards={handleLoadDemoCards}
          />
        )}

        {currentTab === 'GRADING' && (
          <GradingCalculator
            cards={cards}
          />
        )}
      </main>

      {/* Desktop Floating Action Shutter Pokéball Button */}
      <div className="hidden sm:flex fixed bottom-6 right-6 z-30 flex-col items-end gap-3 pointer-events-auto">
        <button
          onClick={() => setIsScannerOpen(true)}
          aria-label="Scan Card with Pokeball Camera"
          className="group relative flex items-center justify-center w-16 h-16 rounded-full border-4 border-slate-900 shadow-[0_10px_25px_rgba(239,68,68,0.5)] transition transform hover:scale-110 active:scale-95 cursor-pointer overflow-hidden"
        >
          {/* Top Red Half */}
          <div className="absolute top-0 left-0 w-full h-1/2 bg-gradient-to-b from-red-500 to-red-600"></div>
          {/* Bottom White Half */}
          <div className="absolute bottom-0 left-0 w-full h-1/2 bg-gradient-to-b from-slate-100 to-slate-200"></div>
          {/* Center Dividing Line */}
          <div className="absolute top-1/2 left-0 w-full h-1.5 bg-slate-950 -translate-y-1/2 z-10"></div>
          {/* Center Shutter Button */}
          <div className="relative w-6 h-6 rounded-full bg-white border-4 border-slate-950 z-20 flex items-center justify-center shadow-lg group-hover:ring-4 group-hover:ring-cyan-400/50 transition">
            <div className="w-2 h-2 rounded-full bg-slate-200 group-hover:bg-cyan-400 transition-colors animate-pulse"></div>
          </div>
        </button>
      </div>

      {/* Optical Scanner Modal */}
      <PokeballScanner
        isOpen={isScannerOpen}
        onClose={() => { setIsScannerOpen(false); refreshByokCount(); }}
        onCardScanned={handleAddCard}
        onOpenSettings={() => setIsSettingsOpen(true)}
      />

      {/* Slab Entry Modal */}
      <SlabVaultModal
        isOpen={isSlabModalOpen}
        onClose={() => setIsSlabModalOpen(false)}
        onAddSlab={handleAddCard}
      />

      {/* Live Physical Pack Camera Scanner Modal */}
      <LivePackScannerModal
        isOpen={isPackModalOpen}
        onClose={() => { setIsPackModalOpen(false); refreshByokCount(); }}
        onAddCardToVault={handleAddCard}
        onOpenSettings={() => setIsSettingsOpen(true)}
      />

      {/* Card Inspection Detail Modal */}
      <CardDetailModal
        card={selectedCardForDetail}
        onClose={() => setSelectedCardForDetail(null)}
        onToggleTrade={handleToggleTrade}
        onDeleteCard={handleDeleteCard}
      />

      {/* User Profile & Logins Switcher Modal */}
      <UserProfileModal
        isOpen={isProfileModalOpen}
        onClose={() => setIsProfileModalOpen(false)}
        currentProfile={currentProfile}
        onSwitchProfile={setCurrentProfile}
        cards={cards}
        onImportCards={setCards}
      />

      {/* Settings — AI Keys (BYOK) */}
      <SettingsModal
        isOpen={isSettingsOpen}
        onClose={() => { setIsSettingsOpen(false); refreshByokCount(); }}
        onSaved={refreshByokCount}
      />

      {/* Footer â€” legal */}
      <footer className="w-full max-w-7xl mx-auto px-3 sm:px-6 pb-6 pt-2 text-center text-xs text-slate-500">
        <a href="/privacy-policy.html" className="underline hover:text-slate-300">Privacy Policy</a>
      </footer>    </div>
  );
}

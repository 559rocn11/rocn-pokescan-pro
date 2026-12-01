import React from 'react';
import { Camera, Award, Package, Layers, Calculator, Sparkles, Plus, Settings } from 'lucide-react';
import { UserProfile } from '../types/pokemon';

interface NavbarProps {
  currentTab: 'PORTFOLIO' | 'PACKS' | 'GRADING';
  onChangeTab: (tab: 'PORTFOLIO' | 'PACKS' | 'GRADING') => void;
  onOpenScanner: () => void;
  onOpenSlabModal: () => void;
  onOpenPackModal: () => void;
  onOpenProfile: () => void;
  onOpenSettings: () => void;
  hasKeys: boolean;
  profile: UserProfile;
  totalVaultValue: number;
}

export const Navbar: React.FC<NavbarProps> = ({
  currentTab,
  onChangeTab,
  onOpenScanner,
  onOpenSlabModal,
  onOpenPackModal,
  onOpenProfile,
  onOpenSettings,
  hasKeys,
  profile,
  totalVaultValue
}) => {
  return (
    <>
      {/* Top Header */}
      <header className="sticky top-0 z-40 bg-slate-950/90 backdrop-blur-md border-b border-slate-800/80">
        <div className="max-w-7xl mx-auto px-3 sm:px-6 h-14 sm:h-16 flex items-center justify-between gap-3">
          
          {/* Brand Logo & Pokéball Icon */}
          <div className="flex items-center gap-2.5">
            <div className="relative flex items-center justify-center w-8 h-8 sm:w-9 sm:h-9 rounded-full border-2 border-slate-900 bg-white overflow-hidden shadow-lg shadow-red-500/20 shrink-0">
              <div className="absolute top-0 left-0 w-full h-1/2 bg-gradient-to-b from-red-500 to-red-600"></div>
              <div className="absolute bottom-0 left-0 w-full h-1/2 bg-slate-100"></div>
              <div className="absolute top-1/2 left-0 w-full h-1 bg-slate-950 -translate-y-1/2 z-10"></div>
              <div className="relative w-3 h-3 rounded-full bg-white border-2 border-slate-950 z-20 flex items-center justify-center">
                <div className="w-1 h-1 rounded-full bg-cyan-400 animate-pulse"></div>
              </div>
            </div>

            <div>
              <div className="flex items-center gap-1.5">
                <span className="text-base sm:text-lg font-black tracking-tight text-white">
                  POKÉ<span className="text-red-500">SCAN</span> PRO
                </span>
                <span className="text-[9px] px-1.5 py-0.2 rounded bg-red-500/20 text-red-400 font-mono font-bold border border-red-500/30">
                  POKEroc
                </span>
              </div>
              <p className="text-[10px] text-slate-300 font-mono hidden sm:block">
                Physical Possession • Live Market Worth &amp; Slab Vault
              </p>
            </div>
          </div>

          {/* Desktop Center Navigation */}
          <nav className="hidden md:flex items-center gap-1 bg-slate-900/90 border border-slate-800 rounded-2xl p-1 text-xs font-semibold">
            <button
              onClick={() => onChangeTab('PORTFOLIO')}
              className={`px-3.5 py-1.5 rounded-xl transition flex items-center gap-1.5 ${
                currentTab === 'PORTFOLIO'
                  ? 'bg-red-500/20 text-red-400 font-bold border border-red-500/30'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              <Layers className="w-3.5 h-3.5" />
              Vault &amp; Portfolio
            </button>
            <button
              onClick={onOpenPackModal}
              className={`px-3.5 py-1.5 rounded-xl transition flex items-center gap-1.5 ${
                currentTab === 'PACKS'
                  ? 'bg-amber-500/20 text-amber-300 font-bold border border-amber-500/30'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              <Sparkles className="w-3.5 h-3.5" />
              Pack Ripper (Camera)
            </button>
            <button
              onClick={() => onChangeTab('GRADING')}
              className={`px-3.5 py-1.5 rounded-xl transition flex items-center gap-1.5 ${
                currentTab === 'GRADING'
                  ? 'bg-cyan-500/20 text-cyan-300 font-bold border border-cyan-500/30'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              <Calculator className="w-3.5 h-3.5" />
              Grading ROI Lab
            </button>
          </nav>

          {/* Right Header Controls */}
          <div className="flex items-center gap-2 sm:gap-3">
            
            {/* Live Portfolio Pill */}
            <div className="px-2.5 py-1 rounded-xl bg-slate-900 border border-slate-800 text-right">
              <div className="text-[9px] text-slate-300 font-mono uppercase leading-none">Vault</div>
              <div className="text-xs sm:text-sm font-black text-emerald-400 font-mono leading-tight">
                ${totalVaultValue.toLocaleString('en-US', { minimumFractionDigits: 0, maximumFractionDigits: 0 })}
              </div>
            </div>

            {/* Desktop Slab Entry */}
            <button
              onClick={onOpenSlabModal}
              className="hidden sm:flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-slate-900 border border-slate-800 hover:border-amber-500/40 text-xs font-semibold text-slate-200 transition"
              title="Add Graded Slab to Database"
            >
              <Award className="w-3.5 h-3.5 text-amber-400" />
              <span>+ Slab</span>
            </button>

            {/* Desktop Pokéball Camera Button */}
            <button
              onClick={onOpenScanner}
              aria-label="Open Pokeball Camera Scanner"
              className="hidden sm:flex items-center gap-2 px-3 py-1.5 rounded-2xl bg-gradient-to-r from-red-600 to-rose-600 hover:from-red-500 hover:to-rose-500 text-white font-bold text-xs shadow-lg shadow-red-600/30 transition transform hover:scale-105 active:scale-95 cursor-pointer"
            >
              <div className="relative w-4 h-4 rounded-full border border-slate-950 bg-white overflow-hidden shrink-0">
                <div className="absolute top-0 left-0 w-full h-1/2 bg-red-600"></div>
                <div className="absolute top-1/2 left-0 w-full h-0.5 bg-slate-950 -translate-y-1/2 z-10"></div>
                <div className="relative w-1.5 h-1.5 rounded-full bg-white border border-slate-950 z-20 m-auto mt-0.5"></div>
              </div>
              <span>Scan Card</span>
            </button>

            {/* Settings — AI Keys (BYOK) */}
            <button
              onClick={onOpenSettings}
              aria-label="Open Settings — AI Keys"
              title="Settings — AI Keys (BYOK)"
              className="relative flex items-center justify-center w-8 h-8 sm:w-9 sm:h-9 rounded-2xl bg-slate-900 border border-slate-800 hover:border-cyan-500/40 text-slate-300 hover:text-white transition cursor-pointer"
            >
              <Settings className="w-4 h-4" />
              {!hasKeys && (
                <span className="absolute -top-0.5 -right-0.5 w-2.5 h-2.5 rounded-full bg-red-500 border-2 border-slate-950" />
              )}
            </button>

            {/* User Profile Avatar */}
            <button
              onClick={onOpenProfile}
              aria-label="Open User Profile"
              className="flex items-center gap-1.5 p-1 rounded-2xl bg-slate-900 border border-slate-800 hover:border-slate-700 transition cursor-pointer"
            >
              <img
                src={profile.avatar}
                alt={profile.username}
                className="w-7 h-7 sm:w-8 sm:h-8 rounded-xl object-cover border border-red-500/60"
              />
            </button>

          </div>

        </div>
      </header>

      {/* Mobile-First Bottom Navigation Bar (Thumb Friendly) */}
      <div className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-slate-950/95 backdrop-blur-lg border-t border-slate-800/80 px-2 py-1.5 pb-safe">
        <div className="flex items-center justify-around max-w-md mx-auto">
          
          {/* Tab 1: Vault */}
          <button
            onClick={() => onChangeTab('PORTFOLIO')}
            className={`flex flex-col items-center justify-center p-1.5 rounded-xl transition ${
              currentTab === 'PORTFOLIO' ? 'text-red-400 font-bold' : 'text-slate-400 hover:text-white'
            }`}
          >
            <Layers className="w-5 h-5 mb-0.5" />
            <span className="text-[10px]">Vault</span>
          </button>

          {/* Tab 2: Pack Ripper */}
          <button
            onClick={onOpenPackModal}
            className="flex flex-col items-center justify-center p-1.5 rounded-xl text-slate-400 hover:text-white transition"
          >
            <Sparkles className="w-5 h-5 mb-0.5 text-amber-400" />
            <span className="text-[10px]">Pack Ripper</span>
          </button>

          {/* Center Pokéball Camera Shutter Trigger */}
          <div className="relative -top-3">
            <button
              onClick={onOpenScanner}
              aria-label="Scan Pokemon Card"
              className="relative flex items-center justify-center w-14 h-14 rounded-full border-3 border-slate-900 bg-white shadow-[0_0_20px_rgba(239,68,68,0.5)] active:scale-95 transition cursor-pointer overflow-hidden ring-2 ring-red-500/40"
            >
              <div className="absolute top-0 left-0 w-full h-1/2 bg-gradient-to-b from-red-500 to-red-600"></div>
              <div className="absolute bottom-0 left-0 w-full h-1/2 bg-slate-100"></div>
              <div className="absolute top-1/2 left-0 w-full h-1.5 bg-slate-950 -translate-y-1/2 z-10"></div>
              <div className="relative w-5 h-5 rounded-full bg-white border-3 border-slate-950 z-20 flex items-center justify-center shadow">
                <div className="w-1.5 h-1.5 rounded-full bg-cyan-400 animate-pulse"></div>
              </div>
            </button>
            <span className="block text-center text-[9px] font-bold text-slate-300 mt-0.5">SCAN</span>
          </div>

          {/* Tab 3: Grading ROI */}
          <button
            onClick={() => onChangeTab('GRADING')}
            className={`flex flex-col items-center justify-center p-1.5 rounded-xl transition ${
              currentTab === 'GRADING' ? 'text-cyan-400 font-bold' : 'text-slate-400 hover:text-white'
            }`}
          >
            <Calculator className="w-5 h-5 mb-0.5" />
            <span className="text-[10px]">Grading</span>
          </button>

          {/* Tab 4: Add Graded Slab */}
          <button
            onClick={onOpenSlabModal}
            className="flex flex-col items-center justify-center p-1.5 rounded-xl text-slate-400 hover:text-white transition"
          >
            <Award className="w-5 h-5 mb-0.5 text-amber-400" />
            <span className="text-[10px]">+ Slab</span>
          </button>

        </div>
      </div>
    </>
  );
};

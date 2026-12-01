import React, { useState } from 'react';
import { X, User, Shield, Award, Sparkles, Download, Upload, LogIn, CheckCircle, Plus } from 'lucide-react';
import { UserProfile, PokemonCard } from '../types/pokemon';
import { INITIAL_USER_PROFILES } from '../data/initialData';

interface UserProfileModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentProfile: UserProfile;
  onSwitchProfile: (profile: UserProfile) => void;
  cards: PokemonCard[];
  onImportCards: (cards: PokemonCard[]) => void;
}

export const UserProfileModal: React.FC<UserProfileModalProps> = ({
  isOpen,
  onClose,
  currentProfile,
  onSwitchProfile,
  cards,
  onImportCards
}) => {
  const [profiles, setProfiles] = useState<UserProfile[]>(INITIAL_USER_PROFILES);
  const [isCreatingNew, setIsCreatingNew] = useState<boolean>(false);
  const [newUsername, setNewUsername] = useState<string>('');
  const [newBio, setNewBio] = useState<string>('');
  const [wishlistInput, setWishlistInput] = useState<string>('');

  if (!isOpen) return null;

  const handleCreateProfile = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newUsername) return;

    const created: UserProfile = {
      id: `user-${Date.now()}`,
      username: newUsername,
      handle: newUsername.toLowerCase().replace(/\s+/g, '_'),
      avatar: "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=120&auto=format&fit=crop&q=80",
      bio: newBio || "Pokémon card collector and trader.",
      level: 1,
      badges: ["Rookie Collector"],
      wishlist: wishlistInput ? wishlistInput.split(',').map(s => s.trim()) : ["Charizard ex"],
      totalScans: 0,
      joinedDate: new Date().toISOString().split('T')[0]
    };

    setProfiles([...profiles, created]);
    onSwitchProfile(created);
    setIsCreatingNew(false);
  };

  const handleExportBackup = () => {
    const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(cards, null, 2));
    const downloadAnchor = document.createElement('a');
    downloadAnchor.setAttribute("href", dataStr);
    downloadAnchor.setAttribute("download", `pokescan-vault-backup-${new Date().toISOString().split('T')[0]}.json`);
    document.body.appendChild(downloadAnchor);
    downloadAnchor.click();
    downloadAnchor.remove();
  };

  const handleImportBackup = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (event) => {
        try {
          const parsed = JSON.parse(event.target?.result as string);
          if (Array.isArray(parsed)) {
            onImportCards(parsed);
            alert(`Successfully restored ${parsed.length} cards to your vault!`);
          }
        } catch (err) {
          alert("Invalid backup JSON file.");
        }
      };
      reader.readAsText(file);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 backdrop-blur-md p-3 sm:p-5 overflow-y-auto">
      <div className="relative w-full max-w-2xl bg-slate-900 border border-slate-800 rounded-3xl overflow-hidden shadow-2xl flex flex-col my-auto max-h-[94vh]">
        
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-800 bg-slate-950/70">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-2xl bg-red-500/20 text-red-400 border border-red-500/30">
              <User className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-white flex items-center gap-2">
                Trainer Collector Profile &amp; Logins
              </h2>
              <p className="text-xs text-slate-400">Switch profiles, customize trade wishlist, and backup your vault</p>
            </div>
          </div>
          <button
            onClick={onClose}
            aria-label="Close profile modal"
            className="p-2 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800 transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content */}
        <div className="p-6 overflow-y-auto space-y-6">
          
          {/* Active Profile Card */}
          <div className="p-5 rounded-2xl bg-gradient-to-br from-slate-950 via-slate-900 to-slate-950 border border-slate-800 shadow-xl flex flex-col sm:flex-row items-center sm:items-start gap-5">
            <img
              src={currentProfile.avatar}
              alt={currentProfile.username}
              className="w-20 h-20 rounded-2xl object-cover border-2 border-red-500 shadow-lg"
            />
            <div className="flex-1 text-center sm:text-left space-y-2">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1">
                <div>
                  <h3 className="text-xl font-black text-white">{currentProfile.username}</h3>
                  <div className="text-xs font-mono text-cyan-400">@{currentProfile.handle}</div>
                </div>
                <div className="px-3 py-1 rounded-full bg-red-500/20 text-red-400 border border-red-500/30 text-xs font-bold font-mono self-center sm:self-auto">
                  Trainer Lvl {currentProfile.level}
                </div>
              </div>

              <p className="text-xs text-slate-300">{currentProfile.bio}</p>

              {/* Badges */}
              <div className="flex flex-wrap items-center justify-center sm:justify-start gap-1.5 pt-1">
                {currentProfile.badges.map((b, idx) => (
                  <span
                    key={idx}
                    className="px-2 py-0.5 rounded-lg bg-amber-500/10 text-amber-300 border border-amber-500/20 text-[10px] font-semibold"
                  >
                    🏆 {b}
                  </span>
                ))}
              </div>
            </div>
          </div>

          {/* Switch or Create Accounts */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-slate-300 uppercase font-mono tracking-wider">
                Select or Switch Collector Account:
              </span>
              <button
                onClick={() => setIsCreatingNew(!isCreatingNew)}
                className="text-xs text-red-400 hover:text-red-300 font-bold flex items-center gap-1"
              >
                <Plus className="w-3.5 h-3.5" />
                {isCreatingNew ? 'Cancel' : 'New Profile'}
              </button>
            </div>

            {isCreatingNew ? (
              <form onSubmit={handleCreateProfile} className="p-4 rounded-2xl bg-slate-950 border border-slate-800 space-y-3">
                <h4 className="text-xs font-bold text-white">Create New Trainer Profile:</h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <input
                    type="text"
                    required
                    placeholder="Trainer Name (e.g. Cynthia)"
                    value={newUsername}
                    onChange={(e) => setNewUsername(e.target.value)}
                    className="px-3 py-2 rounded-xl bg-slate-900 border border-slate-800 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-red-500"
                  />
                  <input
                    type="text"
                    placeholder="Short bio"
                    value={newBio}
                    onChange={(e) => setNewBio(e.target.value)}
                    className="px-3 py-2 rounded-xl bg-slate-900 border border-slate-800 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-red-500"
                  />
                </div>
                <input
                  type="text"
                  placeholder="Wishlist cards (comma separated: e.g. Moonbreon, Gengar VMAX)"
                  value={wishlistInput}
                  onChange={(e) => setWishlistInput(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-800 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-red-500"
                />
                <button
                  type="submit"
                  className="w-full py-2.5 rounded-xl bg-red-600 hover:bg-red-500 text-white font-bold text-xs transition cursor-pointer"
                >
                  Create &amp; Switch to Account
                </button>
              </form>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {profiles.map((p) => (
                  <button
                    key={p.id}
                    onClick={() => onSwitchProfile(p)}
                    className={`p-3 rounded-2xl border text-left flex items-center justify-between transition ${
                      currentProfile.id === p.id
                        ? 'bg-red-500/10 border-red-500/60 ring-2 ring-red-500/30'
                        : 'bg-slate-950 border-slate-800 hover:border-slate-700'
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <img src={p.avatar} alt={p.username} className="w-10 h-10 rounded-xl object-cover" />
                      <div>
                        <div className="font-bold text-white text-xs">{p.username}</div>
                        <div className="text-[10px] text-slate-400 font-mono">@{p.handle}</div>
                      </div>
                    </div>
                    {currentProfile.id === p.id && (
                      <CheckCircle className="w-4 h-4 text-red-400" />
                    )}
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Wishlist Showcase */}
          <div className="p-4 rounded-2xl bg-slate-950 border border-slate-800 space-y-2">
            <span className="text-xs font-bold text-slate-300 block">
              Cards on Your Trade Wishlist:
            </span>
            <div className="flex flex-wrap gap-2">
              {currentProfile.wishlist.map((item, idx) => (
                <span
                  key={idx}
                  className="px-3 py-1 rounded-xl bg-slate-900 border border-cyan-500/30 text-cyan-300 text-xs font-medium"
                >
                  ✨ {item}
                </span>
              ))}
            </div>
          </div>

          {/* Backup & Restore Data */}
          <div className="p-4 rounded-2xl bg-slate-950 border border-slate-800 flex items-center justify-between">
            <div>
              <div className="text-xs font-bold text-white">Vault Data &amp; Cloud Export</div>
              <div className="text-[11px] text-slate-400">Save your scanned cards or transfer to another device</div>
            </div>
            <div className="flex items-center gap-2">
              <button
                onClick={handleExportBackup}
                className="px-3 py-1.5 rounded-xl bg-slate-900 border border-slate-700 hover:border-slate-600 text-xs font-semibold text-slate-200 flex items-center gap-1.5 transition"
              >
                <Download className="w-3.5 h-3.5 text-cyan-400" />
                Export JSON
              </button>
              <label className="px-3 py-1.5 rounded-xl bg-slate-900 border border-slate-700 hover:border-slate-600 text-xs font-semibold text-slate-200 flex items-center gap-1.5 transition cursor-pointer">
                <Upload className="w-3.5 h-3.5 text-amber-400" />
                Restore
                <input
                  type="file"
                  accept=".json"
                  onChange={handleImportBackup}
                  className="hidden"
                />
              </label>
            </div>
          </div>

        </div>

      </div>
    </div>
  );
};

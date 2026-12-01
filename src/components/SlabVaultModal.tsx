import React, { useState, useRef } from 'react';
import { X, Award, Shield, CheckCircle, Search, Sparkles, Barcode, Camera, RotateCcw, Zap } from 'lucide-react';
import confetti from 'canvas-confetti';
import { PokemonCard, GradingCompany } from '../types/pokemon';
import { ThreeDCardEffect } from './ThreeDCardEffect';

interface SlabVaultModalProps {
  isOpen: boolean;
  onClose: () => void;
  onAddSlab: (card: PokemonCard) => void;
}

const PRESET_POPULAR_SLABS = [
  {
    name: "Charizard ex (151 SIR)",
    set: "151",
    number: "199/165",
    year: 2023,
    company: "PSA" as GradingCompany,
    grade: 10,
    label: "GEM MT 10",
    cert: "88941032",
    price: 420.00,
    image: "https://images.pokemontcg.io/sv3pt5/199_hires.png"
  },
  {
    name: "Umbreon VMAX (Moonbreon)",
    set: "Evolving Skies",
    number: "215/203",
    year: 2021,
    company: "BGS" as GradingCompany,
    grade: 9.5,
    label: "PRISTINE 9.5",
    cert: "001429810",
    price: 1350.00,
    image: "https://images.pokemontcg.io/swsh7/215_hires.png"
  },
  {
    name: "Pikachu with Grey Felt Hat",
    set: "SVP Black Star Promos",
    number: "085",
    year: 2023,
    company: "PSA" as GradingCompany,
    grade: 10,
    label: "GEM MT 10",
    cert: "81203911",
    price: 240.00,
    image: "https://images.pokemontcg.io/svp/085_hires.png"
  },
  {
    name: "Gengar VMAX Alt Art",
    set: "Fusion Strike",
    number: "271/264",
    year: 2021,
    company: "CGC" as GradingCompany,
    grade: 10,
    label: "PRISTINE 10",
    cert: "419082103",
    price: 680.00,
    image: "https://images.pokemontcg.io/swsh8/271_hires.png"
  }
];

export const SlabVaultModal: React.FC<SlabVaultModalProps> = ({
  isOpen,
  onClose,
  onAddSlab
}) => {
  const [company, setCompany] = useState<GradingCompany>('PSA');
  const [cardName, setCardName] = useState<string>('');
  const [setName, setSetName] = useState<string>('');
  const [cardNumber, setCardNumber] = useState<string>('');
  const [releaseYear, setReleaseYear] = useState<number>(2024);
  const [grade, setGrade] = useState<number>(10);
  const [label, setLabel] = useState<string>('GEM MT 10');
  const [certNumber, setCertNumber] = useState<string>('');
  const [marketPrice, setMarketPrice] = useState<string>('');
  const [boughtPrice, setBoughtPrice] = useState<string>('');
  const [imageUrl, setImageUrl] = useState<string>('');
  const [isForTrade, setIsForTrade] = useState<boolean>(false);
  const [isGrail, setIsGrail] = useState<boolean>(true);

  // Camera capture states for physical slab
  const [isCameraActive, setIsCameraActive] = useState<boolean>(false);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);

  if (!isOpen) return null;

  const startSlabCamera = async () => {
    try {
      if (streamRef.current) {
        streamRef.current.getTracks().forEach(t => t.stop());
      }
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: { ideal: 'environment' }, width: { ideal: 1280 }, height: { ideal: 720 } }
      });
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        videoRef.current.play();
      }
      setIsCameraActive(true);
    } catch (e) {
      console.warn("Could not start slab camera:", e);
      alert("Camera access was not granted. You can enter an image URL or pick a preset.");
    }
  };

  const snapSlabPhoto = () => {
    if (videoRef.current) {
      const canvas = document.createElement('canvas');
      canvas.width = videoRef.current.videoWidth || 640;
      canvas.height = videoRef.current.videoHeight || 480;
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.drawImage(videoRef.current, 0, 0, canvas.width, canvas.height);
        const dataUrl = canvas.toDataURL('image/jpeg', 0.85);
        setImageUrl(dataUrl);
      }
    }
    stopSlabCamera();
  };

  const stopSlabCamera = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach(t => t.stop());
      streamRef.current = null;
    }
    setIsCameraActive(false);
  };

  const handleApplyPreset = (preset: typeof PRESET_POPULAR_SLABS[0]) => {
    setCardName(preset.name);
    setSetName(preset.set);
    setCardNumber(preset.number);
    setReleaseYear(preset.year);
    setCompany(preset.company);
    setGrade(preset.grade);
    setLabel(preset.label);
    setCertNumber(preset.cert);
    setMarketPrice(preset.price.toString());
    setImageUrl(preset.image);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!cardName || !certNumber) {
      alert("Please enter the card name and slab cert number.");
      return;
    }

    const parsedPrice = parseFloat(marketPrice) || 150;
    const fallbackImage = imageUrl || "https://images.pokemontcg.io/sv8/238_hires.png";

    const newSlab: PokemonCard = {
      id: `slab-${Date.now()}`,
      name: cardName,
      set: setName || "Pokemon TCG",
      number: cardNumber || "001",
      rarity: "Graded Slab",
      releaseYear: releaseYear || 2024,
      image: fallbackImage,
      variant: "SECRET_RARE",
      isSlab: true,
      slabDetails: {
        company,
        grade,
        label: label || `${company} ${grade}`,
        certNumber,
        subgrades: {
          centering: grade,
          corners: grade,
          edges: grade,
          surface: grade
        }
      },
      condition: grade >= 9.5 ? "MINT" : "NEAR_MINT",
      prices: {
        rawMarket: Math.round(parsedPrice * 0.4),
        psa10: company === 'PSA' && grade === 10 ? parsedPrice : undefined,
        psa9: company === 'PSA' && grade === 9 ? parsedPrice : undefined,
        bgs10: company === 'BGS' && grade >= 9.5 ? parsedPrice : undefined,
        cgc10: company === 'CGC' && grade >= 9.5 ? parsedPrice : undefined,
        boughtPrice: boughtPrice ? parseFloat(boughtPrice) : undefined
      },
      pullScore: 95,
      tags: ["Certified Slab", company, `Grade ${grade}`],
      forTrade: isForTrade,
      isGrail,
      dateAdded: new Date().toISOString().split('T')[0]
    };

    confetti({
      particleCount: 60,
      spread: 70,
      origin: { y: 0.6 }
    });

    onAddSlab(newSlab);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/95 backdrop-blur-md p-3 sm:p-5 overflow-y-auto">
      <div className="relative w-full max-w-2xl bg-slate-900 border border-slate-800 rounded-3xl overflow-hidden shadow-2xl flex flex-col my-auto max-h-[94vh]">
        
        {/* Header */}
        <div className="flex items-center justify-between px-5 sm:px-6 py-4 border-b border-slate-800 bg-slate-950/70">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-2xl bg-amber-500/20 text-amber-400 border border-amber-500/30">
              <Award className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-sm sm:text-base font-bold text-white flex items-center gap-2">
                Certified Graded Slab Vault
                <span className="text-[10px] px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-400 font-mono border border-amber-500/30">
                  PSA • BGS • CGC • SGC
                </span>
              </h2>
              <p className="text-xs text-slate-400">Log a slab you own into your POKEroc database</p>
            </div>
          </div>
          <button
            onClick={() => {
              stopSlabCamera();
              onClose();
            }}
            aria-label="Close slab modal"
            className="p-2 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800 transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content */}
        <div className="p-5 sm:p-6 overflow-y-auto space-y-5">
          
          {/* Quick Presets */}
          <div className="p-3.5 rounded-2xl bg-slate-950/70 border border-slate-800/80">
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-bold text-slate-300 flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5 text-amber-400" />
                Quick Presets (or type your card info below):
              </span>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {PRESET_POPULAR_SLABS.map((preset, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => handleApplyPreset(preset)}
                  className="p-2 rounded-xl bg-slate-900 border border-slate-800 hover:border-amber-500/50 text-left transition"
                >
                  <div className="text-[11px] font-bold text-white truncate">{preset.name}</div>
                  <div className="text-[10px] font-mono text-amber-400">{preset.company} {preset.grade} • ${preset.price}</div>
                </button>
              ))}
            </div>
          </div>

          {/* Form */}
          <form onSubmit={handleSubmit} className="space-y-4">
            
            {/* Grading Company Selector */}
            <div>
              <label className="text-xs font-semibold text-slate-300 block mb-1.5">
                Grading Authentication Company
              </label>
              <div className="grid grid-cols-4 gap-2">
                {(['PSA', 'BGS', 'CGC', 'SGC'] as GradingCompany[]).map((c) => (
                  <button
                    key={c}
                    type="button"
                    onClick={() => {
                      setCompany(c);
                      if (c === 'PSA') setLabel('GEM MT 10');
                      if (c === 'BGS') setLabel('PRISTINE 9.5');
                      if (c === 'CGC') setLabel('PRISTINE 10');
                      if (c === 'SGC') setLabel('GEM MT 10');
                    }}
                    className={`py-2 rounded-xl text-xs font-bold border transition ${
                      company === c
                        ? 'bg-red-500/20 text-red-400 border-red-500/50'
                        : 'bg-slate-950 border-slate-800 text-slate-400 hover:text-white'
                    }`}
                  >
                    {c}
                  </button>
                ))}
              </div>
            </div>

            {/* Card Name */}
            <div>
              <label className="text-xs font-semibold text-slate-300 block mb-1">
                Card Name *
              </label>
              <input
                type="text"
                required
                placeholder="e.g. Charizard ex, Pikachu ex, Umbreon VMAX"
                value={cardName}
                onChange={(e) => setCardName(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-red-500"
              />
            </div>

            {/* Set Name & Number */}
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-xs font-semibold text-slate-300 block mb-1">
                  Set Name
                </label>
                <input
                  type="text"
                  placeholder="e.g. 151, Surging Sparks, Evolving Skies"
                  value={setName}
                  onChange={(e) => setSetName(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-red-500"
                />
              </div>
              <div>
                <label className="text-xs font-semibold text-slate-300 block mb-1">
                  Card Number
                </label>
                <input
                  type="text"
                  placeholder="e.g. 199/165 or 238/191"
                  value={cardNumber}
                  onChange={(e) => setCardNumber(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-red-500"
                />
              </div>
            </div>

            {/* Grade, Label & Cert */}
            <div className="grid grid-cols-3 gap-3">
              <div>
                <label className="text-xs font-semibold text-slate-300 block mb-1">
                  Numeric Grade
                </label>
                <select
                  value={grade}
                  onChange={(e) => setGrade(parseFloat(e.target.value))}
                  className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-xs text-white focus:outline-none focus:border-red-500"
                >
                  <option value={10}>10 - Gem Mint</option>
                  <option value={9.5}>9.5 - Mint+</option>
                  <option value={9}>9 - Mint</option>
                  <option value={8.5}>8.5 - NM-MT+</option>
                  <option value={8}>8 - NM-MT</option>
                  <option value={7}>7 - Near Mint</option>
                </select>
              </div>

              <div>
                <label className="text-xs font-semibold text-slate-300 block mb-1">
                  Label Text
                </label>
                <input
                  type="text"
                  value={label}
                  onChange={(e) => setLabel(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-xs text-white focus:outline-none focus:border-red-500"
                />
              </div>

              <div>
                <label className="text-xs font-semibold text-slate-300 block mb-1">
                  Cert Number *
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. 78491024"
                  value={certNumber}
                  onChange={(e) => setCertNumber(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-xs text-white focus:outline-none focus:border-red-500"
                />
              </div>
            </div>

            {/* Financial Valuation */}
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-xs font-semibold text-slate-300 block mb-1">
                  Slab Current Market Value ($) *
                </label>
                <input
                  type="number"
                  step="0.01"
                  required
                  placeholder="e.g. 420.00"
                  value={marketPrice}
                  onChange={(e) => setMarketPrice(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-xs text-white focus:outline-none focus:border-red-500"
                />
              </div>
              <div>
                <label className="text-xs font-semibold text-slate-300 block mb-1">
                  What You Paid ($) (Optional)
                </label>
                <input
                  type="number"
                  step="0.01"
                  placeholder="e.g. 350.00"
                  value={boughtPrice}
                  onChange={(e) => setBoughtPrice(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-xs text-white focus:outline-none focus:border-red-500"
                />
              </div>
            </div>

            {/* Slab Camera Photo Snapshot Feature */}
            <div className="p-3.5 rounded-2xl bg-slate-950 border border-slate-800 space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-slate-300 flex items-center gap-1.5">
                  <Camera className="w-4 h-4 text-amber-400" />
                  Slab Photo (Live Camera or Image URL)
                </span>
                {!isCameraActive ? (
                  <button
                    type="button"
                    onClick={startSlabCamera}
                    className="px-2.5 py-1 rounded-lg bg-amber-500/20 text-amber-300 border border-amber-500/40 text-[11px] font-bold flex items-center gap-1 transition"
                  >
                    <Camera className="w-3 h-3" /> Snap Photo with Camera
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={stopSlabCamera}
                    className="px-2.5 py-1 rounded-lg bg-slate-800 text-slate-300 text-[11px] font-bold"
                  >
                    Cancel Camera
                  </button>
                )}
              </div>

              {isCameraActive && (
                <div className="relative aspect-4/3 w-full bg-slate-950 rounded-xl overflow-hidden border border-amber-500/50 flex flex-col items-center justify-center">
                  <video ref={videoRef} playsInline muted className="w-full h-full object-cover" />
                  <div className="absolute inset-4 border-2 border-dashed border-amber-400/80 rounded-xl pointer-events-none flex items-center justify-center text-[11px] text-amber-300 font-mono">
                    ALIGN SLAB IN FRAME
                  </div>
                  <button
                    type="button"
                    onClick={snapSlabPhoto}
                    className="absolute bottom-3 px-5 py-2 rounded-xl bg-amber-500 text-slate-950 font-black text-xs shadow-lg cursor-pointer flex items-center gap-1.5"
                  >
                    <Camera className="w-4 h-4" /> Capture Photo
                  </button>
                </div>
              )}

              {imageUrl && !isCameraActive && (
                <div className="flex items-center gap-3 p-2 rounded-xl bg-slate-900 border border-slate-800">
                  <img src={imageUrl} alt="Slab" className="w-12 h-16 object-contain rounded" />
                  <div className="flex-1 text-xs">
                    <span className="text-emerald-400 font-bold block">✓ Photo Attached</span>
                    <span className="text-[10px] text-slate-400 truncate max-w-xs block">{imageUrl}</span>
                  </div>
                </div>
              )}

              <div>
                <input
                  type="url"
                  placeholder="Or paste artwork image URL..."
                  value={imageUrl}
                  onChange={(e) => setImageUrl(e.target.value)}
                  className="w-full px-3 py-1.5 rounded-xl bg-slate-900 border border-slate-800 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-red-500"
                />
              </div>
            </div>

            {/* Checkbox Flags */}
            <div className="flex items-center gap-6 pt-1 text-xs">
              <label className="flex items-center gap-2 text-slate-300 cursor-pointer">
                <input
                  type="checkbox"
                  checked={isGrail}
                  onChange={(e) => setIsGrail(e.target.checked)}
                  className="w-4 h-4 rounded text-amber-500 bg-slate-950 border-slate-700"
                />
                Mark as <span className="text-amber-400 font-bold">Personal Grail</span>
              </label>

              <label className="flex items-center gap-2 text-slate-300 cursor-pointer">
                <input
                  type="checkbox"
                  checked={isForTrade}
                  onChange={(e) => setIsForTrade(e.target.checked)}
                  className="w-4 h-4 rounded text-cyan-500 bg-slate-950 border-slate-700"
                />
                Available for <span className="text-cyan-400 font-bold">Trade</span>
              </label>
            </div>

            <div className="pt-2">
              <button
                type="submit"
                className="w-full py-3.5 rounded-2xl bg-gradient-to-r from-red-600 via-rose-600 to-amber-600 text-white font-bold text-xs shadow-lg shadow-red-600/30 hover:opacity-95 transition cursor-pointer flex items-center justify-center gap-2"
              >
                <CheckCircle className="w-4 h-4" />
                Add Slab to POKEroc Vault
              </button>
            </div>

          </form>

        </div>

      </div>
    </div>
  );
};

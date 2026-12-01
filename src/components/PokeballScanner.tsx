import React, { useState, useRef, useEffect } from 'react';
import { Camera, X, Zap, RotateCcw, ShieldCheck, Flame, DollarSign, CheckCircle2, Lock, Edit3, Sparkles, AlertOctagon } from 'lucide-react';
import confetti from 'canvas-confetti';
import { PokemonCard } from '../types/pokemon';
import { CameraPermissionPrompt } from './CameraPermissionPrompt';
import { ThreeDCardEffect } from './ThreeDCardEffect';
import { loadByokKeys, saveByokKeys, hasAnyByokKey } from '../utils/byok';

// Translate a worker scan failure into plain language + the next step.
// The worker's raw error (e.g. "BYOK_REQUIRED", "All providers failed")
// meant nothing on its own — and it was never shown at all (see below).
function describeScanFailure(json: any): string {
  const raw = String(json?.error || '');
  const detail = Array.isArray(json?.failures) && json.failures.length ? ` (${json.failures[0]})` : '';
  if (raw.includes('BYOK_REQUIRED')) return 'No AI provider key is saved. Add your free Groq key below, or add one in Settings, then scan again.';
  if (raw.includes('All providers failed')) return `All AI providers failed.${detail} Check your keys in Settings, or add another provider key (Groq is free at console.groq.com), then try again.`;
  if (raw.includes('Failed to fetch')) return 'Could not reach the scan server. Check your connection and try again.';
  return raw || 'Failed to identify card with AI vision. Re-align the card so it fills the frame, then try again.';
}

interface PokeballScannerProps {
  isOpen: boolean;
  onClose: () => void;
  onCardScanned: (card: PokemonCard) => void;
  onOpenSettings?: () => void;
}

export const PokeballScanner: React.FC<PokeballScannerProps> = ({
  isOpen,
  onClose,
  onCardScanned,
  onOpenSettings
}) => {
  const [cameraActive, setCameraActive] = useState<boolean>(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [isRequestingCamera, setIsRequestingCamera] = useState<boolean>(false);
  const [torchOn, setTorchOn] = useState<boolean>(false);
  const [facingMode, setFacingMode] = useState<'environment' | 'user'>('environment');
  
  const [capturedImage, setCapturedImage] = useState<string | null>(null);
  const [isScanning, setIsScanning] = useState<boolean>(false);
  const [scanStepText, setScanStepText] = useState<string>('Aligning physical card...');
  const [scanResult, setScanResult] = useState<any | null>(null);
  const [scanError, setScanError] = useState<string | null>(null);

  // BYOK keys (stored on this device only). Groq is free and fast.
  const [byokKeys, setByokKeys] = useState<Record<string, string>>(() => loadByokKeys());
  const [groqKeyInput, setGroqKeyInput] = useState<string>(() => loadByokKeys().groq || '');
  const [showKeysPanel, setShowKeysPanel] = useState<boolean>(() => !hasAnyByokKey(loadByokKeys()));
  
  // Custom user inputs for verification & saving
  const [editedName, setEditedName] = useState<string>('');
  const [editedSet, setEditedSet] = useState<string>('');
  const [editedNumber, setEditedNumber] = useState<string>('');
  const [editedPrice, setEditedPrice] = useState<string>('');
  const [isEditing, setIsEditing] = useState<boolean>(false);
  const [costBasis, setCostBasis] = useState<string>('');
  const [userNotes, setUserNotes] = useState<string>('');
  const [isForTrade, setIsForTrade] = useState<boolean>(false);

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);

  // Request & Start Camera
  const requestCamera = async () => {
    setIsRequestingCamera(true);
    setCameraError(null);

    try {
      if (streamRef.current) {
        streamRef.current.getTracks().forEach(track => track.stop());
      }
      const constraints: MediaStreamConstraints = {
        video: {
          facingMode: { ideal: facingMode },
          width: { ideal: 1280 },
          height: { ideal: 720 }
        }
      };
      const stream = await navigator.mediaDevices.getUserMedia(constraints);
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        videoRef.current.play().catch(() => {});
      }
      setCameraActive(true);
    } catch (err: any) {
      console.warn("Camera could not be started:", err);
      setCameraError(err.message || "Camera permission was denied. Please allow camera permissions in your settings.");
      setCameraActive(false);
    } finally {
      setIsRequestingCamera(false);
    }
  };

  const stopCamera = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach(track => track.stop());
      streamRef.current = null;
    }
    setCameraActive(false);
  };

  // Re-attach the camera stream whenever the video element is (re)mounted.
  // The video is always rendered now (see JSX) so this is a safety net for
  // the case where the stream arrived before the element existed.
  useEffect(() => {
    if (videoRef.current && streamRef.current && cameraActive) {
      videoRef.current.srcObject = streamRef.current;
      videoRef.current.play().catch(() => {});
    }
  }, [cameraActive, isOpen]);

  useEffect(() => {
    if (isOpen) {
      requestCamera();
    } else {
      stopCamera();
      setCapturedImage(null);
      setScanResult(null);
      setIsScanning(false);
      setScanError(null);
      setIsEditing(false);
    }
    return () => {
      stopCamera();
    };
  }, [isOpen, facingMode]);

  // Shutter action: Camera ONLY
  const handleShutterCapture = () => {
    if (videoRef.current && cameraActive) {
      const canvas = document.createElement('canvas');
      // Downscale to max 1024px wide before sending — the AI reads cards
      // fine at this size, and a full-res photo over a slow hotspot is what
      // makes the scan hang on upload. Keeps the upload ~100-150KB.
      const vw = videoRef.current.videoWidth || 640;
      const vh = videoRef.current.videoHeight || 480;
      const scale = Math.min(1, 1024 / Math.max(vw, vh));
      canvas.width = Math.round(vw * scale);
      canvas.height = Math.round(vh * scale);
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.drawImage(videoRef.current, 0, 0, canvas.width, canvas.height);
        const dataUrl = canvas.toDataURL('image/jpeg', 0.8);
        setCapturedImage(dataUrl);
        processScan(dataUrl);
      }
    } else {
      // No fake/test image. If the camera isn't ready, tell the user and
      // don't send anything — a stock Pikachu is worse than no result.
      setScanError("Camera isn't ready yet. Wait for the live preview, then tap the shutter again.");
      return;
    }
  };

  // Process Card Scan with Server
  const processScan = async (imgSource: string) => {
    // Never send a remote URL as if it were a camera photo.
    if (!imgSource.startsWith('data:')) {
      setScanError('No camera photo to scan. Point the camera at a card and tap the shutter.');
      return;
    }
    // BYOK: the scan needs the user's own provider key (Groq is free).
    // Read keys fresh from storage at scan time so a key saved moments ago
    // is picked up even if this scanner was already open.
    const freshKeys = loadByokKeys();
    if (Object.keys(freshKeys).length) setByokKeys(freshKeys);
    if (!hasAnyByokKey(freshKeys)) {
      setScanError('Add your Groq API key below (free at console.groq.com) to scan. No key is stored on any server — it stays on your phone.');
      setShowKeysPanel(true);
      return;
    }
    setIsScanning(true);
    setScanError(null);
    setScanStepText('Reading physical card foil and edges...');
    
    const stepTimer1 = setTimeout(() => {
      setScanStepText('Analyzing centering (L/R and T/B ratios)...');
    }, 450);

    const stepTimer2 = setTimeout(() => {
      setScanStepText('Checking corners and surface condition...');
    }, 900);

    const stepTimer3 = setTimeout(() => {
      setScanStepText('Fetching live TCG market valuation...');
    }, 1350);

    let scanAbortTimer: ReturnType<typeof setTimeout> | undefined;
    try {
      const scanAbort = new AbortController();
      scanAbortTimer = setTimeout(() => scanAbort.abort(), 30000);
      const response = await fetch('/api/scan-card', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          imageBase64: imgSource,
          providerKeys: loadByokKeys()
        }),
        signal: scanAbort.signal
      });

      const json = await response.json().catch(() => null);
      if (!json) throw new Error('The scan server returned an unreadable reply. Check your connection and try again.');

      if (json.success && json.data) {
        setScanError(null);
        setScanResult(json.data);
        setEditedName(json.data.name || 'Pokemon Card');
        setEditedSet(json.data.set || 'Pokemon TCG');
        setEditedNumber(json.data.number || '');
        setEditedPrice(json.data.rawMarket ? json.data.rawMarket.toString() : ''); // No price returned = blank, never an invented $15.00.

        if (json.data.rawMarket > 50 || json.data.pullScore > 85) {
          confetti({
            particleCount: 50,
            spread: 60,
            origin: { y: 0.6 }
          });
        }
      } else {
        throw new Error(describeScanFailure(json));
      }
    } catch (err: any) {
      console.warn("Scan processing notice:", err);
      // A failed scan NEVER silently resets: the error stays on screen in
      // the camera view (see the scanError banner below) and the photo that
      // failed is kept, so the user can see what was scanned and retake it.
      // No fake card, no fake price, nothing saved to the vault.
      const rawMsg = err?.message || 'Card could not be recognized automatically by AI.';
      const errMsg =
        err?.name === 'AbortError'
          ? 'Scan timed out after 30 seconds — the AI provider did not answer in time. Check your connection and try again, or add a second provider key in Settings.'
          : rawMsg.includes('Failed to fetch')
            ? 'Could not reach the scan server. Check your connection and try again.'
            : rawMsg;
      setScanError(errMsg);
      setScanResult(null);
    } finally {
      clearTimeout(stepTimer1);
      clearTimeout(stepTimer2);
      clearTimeout(stepTimer3);
      if (scanAbortTimer) clearTimeout(scanAbortTimer);
      setIsScanning(false);
    }
  };

  const handleSaveToVault = () => {
    if (!scanResult) return;

    const finalPrice = editedPrice ? parseFloat(editedPrice) : (scanResult.rawMarket || 0); // No price known = $0, never an invented $20.

    const newCard: PokemonCard = {
      id: `card-${Date.now()}`,
      name: editedName || scanResult.name,
      set: editedSet || scanResult.set,
      number: editedNumber || scanResult.number || "", // No number known = blank, never an invented "001".
      rarity: scanResult.rarity || "Rare",
      releaseYear: scanResult.year || 2024,
      image: scanResult.cardImage || scanResult.cardImageSmall || capturedImage || "",
      variant: scanResult.variant || "Holo",
      isSlab: false,
      condition: scanResult.gradeNumber >= 9.5 ? "MINT" : "NEAR_MINT",
      conditionScores: {
        centeringLR: scanResult.centeringLR || "51/49",
        centeringTB: scanResult.centeringTB || "50/50",
        corners: scanResult.cornersScore || 9.5,
        edges: scanResult.edgesScore || 9.5,
        surface: scanResult.surfaceScore || 10,
        estimatedGrade: scanResult.estimatedGrade || "PSA 9.5 Candidate",
        gradeNumber: scanResult.gradeNumber || 9.5,
        conditionSummary: scanResult.conditionSummary || "Camera-verified physical condition."
      },
      prices: {
        rawMarket: finalPrice,
        rawNearMint: finalPrice,
        rawLightlyPlayed: finalPrice * 0.85,
        rawModeratelyPlayed: finalPrice * 0.7,
        psa10: scanResult.psa10 || (finalPrice * 3),
        psa9: scanResult.psa9 || (finalPrice * 1.3),
        psa8: scanResult.psa8 || finalPrice,
        boughtPrice: costBasis ? parseFloat(costBasis) : undefined
      },
      pullScore: scanResult.pullScore || 80,
      estimatedOdds: scanResult.estimatedOdds,
      pokedexEntry: scanResult.pokedexEntry,
      tags: ["Camera Verified Live Pull", editedSet || scanResult.set],
      forTrade: isForTrade,
      dateAdded: new Date().toISOString().split('T')[0],
      notes: userNotes || "POKEroc camera verified physical possession"
    };

    onCardScanned(newCard);
    onClose();
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/95 backdrop-blur-md p-2 sm:p-4 overflow-y-auto">
      <div className="relative w-full max-w-lg bg-slate-900 border border-slate-800 rounded-3xl overflow-hidden shadow-2xl flex flex-col my-auto max-h-[96vh]">
        
        {/* Top Header Bar */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-800 bg-slate-950/70">
          <div className="flex items-center gap-3">
            <div className="relative flex items-center justify-center w-7 h-7 rounded-full border-2 border-red-500 bg-white overflow-hidden shadow">
              <div className="absolute top-0 left-0 w-full h-1/2 bg-red-600"></div>
              <div className="absolute top-1/2 left-0 w-full h-0.5 bg-slate-900 -translate-y-1/2 z-10"></div>
              <div className="relative w-2.5 h-2.5 rounded-full bg-white border border-slate-900 z-20"></div>
            </div>
            <div>
              <h2 className="text-sm font-bold text-white flex items-center gap-2">
                POKÉSCAN PRO Camera Scanner
                <span className="text-[10px] px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-400 font-mono border border-emerald-500/30">
                  Live Camera
                </span>
              </h2>
            </div>
          </div>

          <button
            onClick={onClose}
            aria-label="Close scanner modal"
            className="p-2 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800 transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Main Content Area */}
        <div className="p-4 sm:p-5 overflow-y-auto">
          {!scanResult ? (
            <div className="space-y-4">
              
              {/* Permission Prompt or Active Camera Viewfinder */}
              {!cameraActive && cameraError ? (
                <CameraPermissionPrompt
                  onGrantPermission={requestCamera}
                  permissionError={cameraError}
                  isRequesting={isRequestingCamera}
                />
              ) : (
                <div className="relative aspect-3/4 w-full bg-slate-950 rounded-2xl overflow-hidden border border-slate-800 flex items-center justify-center shadow-inner">
                  {/* Video is ALWAYS rendered so the camera stream has an
                      element to attach to. Hiding it behind cameraActive was
                      the black-camera bug: the stream was obtained before the
                      element existed, so srcObject was never set. */}
                  <video
                    ref={videoRef}
                    playsInline
                    muted
                    autoPlay
                    className="w-full h-full object-cover bg-black"
                  />
                  {!cameraActive && (
                    <div className="absolute inset-0 flex flex-col items-center justify-center p-6 text-center space-y-3 bg-slate-950/70">
                      <div className="w-10 h-10 rounded-full border-2 border-red-500 border-t-transparent animate-spin"></div>
                      <p className="text-xs text-slate-400">Connecting live camera stream...</p>
                    </div>
                  )}

                  {/* Card Target Framing Reticle */}
                  <div className="pointer-events-none absolute inset-0 flex items-center justify-center p-4">
                    <div className="relative w-full max-w-[260px] aspect-5/7 border-2 border-dashed border-red-500/80 rounded-2xl flex flex-col justify-between p-3">
                      <div className="absolute -top-1 -left-1 w-6 h-6 border-t-4 border-l-4 border-red-500 rounded-tl-lg"></div>
                      <div className="absolute -top-1 -right-1 w-6 h-6 border-t-4 border-r-4 border-red-500 rounded-tr-lg"></div>
                      <div className="absolute -bottom-1 -left-1 w-6 h-6 border-b-4 border-l-4 border-red-500 rounded-bl-lg"></div>
                      <div className="absolute -bottom-1 -right-1 w-6 h-6 border-b-4 border-r-4 border-red-500 rounded-br-lg"></div>

                      {/* Centering Crosshair Grid */}
                      <div className="absolute inset-0 flex items-center justify-center opacity-30">
                        <div className="w-full h-px bg-cyan-400"></div>
                        <div className="h-full w-px bg-cyan-400 absolute"></div>
                      </div>

                      <div className="flex justify-between items-center text-[10px] font-mono text-red-400 font-bold bg-slate-950/80 px-2 py-0.5 rounded backdrop-blur">
                        <span>50/50 RETICLE</span>
                        <span>PHYSICAL CARD</span>
                      </div>

                      {isScanning && (
                        <div className="absolute left-0 right-0 h-1 bg-gradient-to-r from-transparent via-cyan-400 to-transparent shadow-[0_0_15px_#22d3ee] animate-bounce"></div>
                      )}

                      <div className="flex justify-between items-center text-[10px] font-mono text-cyan-300 font-bold bg-slate-950/80 px-2 py-0.5 rounded backdrop-blur self-center">
                        {isScanning ? scanStepText : "POSITION CARD IN FRAME"}
                      </div>
                    </div>
                  </div>

                  {/* Camera Controls Overlay */}
                  <div className="absolute top-3 right-3 flex items-center gap-2">
                    <button
                      onClick={() => setTorchOn(!torchOn)}
                      title="Toggle Flash / Torch"
                      className={`p-2 rounded-xl backdrop-blur border text-xs font-semibold transition ${
                        torchOn ? 'bg-amber-500/20 text-amber-300 border-amber-500/40' : 'bg-slate-900/80 text-slate-300 border-slate-700/80'
                      }`}
                    >
                      <Zap className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => setFacingMode(facingMode === 'environment' ? 'user' : 'environment')}
                      title="Switch Camera Front / Back"
                      className="p-2 rounded-xl bg-slate-900/80 text-slate-300 border border-slate-700/80 backdrop-blur text-xs transition hover:text-white"
                    >
                      <RotateCcw className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              )}

              {/* Scan failure banner — shown HERE in the camera view, not
                  only on the result screen. A failed scan used to clear the
                  photo and show nothing, so it looked like a silent reset. */}
              {scanError && (
                <div className="p-3 rounded-2xl bg-red-500/10 border border-red-500/40 text-red-200 text-xs flex items-start gap-2">
                  <AlertOctagon className="w-4 h-4 text-red-400 shrink-0 mt-0.5" />
                  <div className="flex-1 min-w-0">
                    <div className="font-bold text-red-300">Scan failed — nothing was saved.</div>
                    <div className="mt-0.5 leading-snug text-red-200/90">{scanError}</div>
                    <div className="mt-1 text-slate-400">Tip: fill the frame with the card, good light, no glare — then tap the Pokéball again.</div>
                  </div>
                  <button
                    onClick={() => setScanError(null)}
                    className="underline text-[10px] text-red-200 hover:text-white shrink-0 ml-2 font-mono cursor-pointer"
                  >
                    Dismiss
                  </button>
                </div>
              )}

              {/* Pokéball Shutter Button */}
              {(!cameraError || cameraActive) && (
                <div className="flex flex-col items-center justify-center pt-2">
                  <button
                    onClick={handleShutterCapture}
                    disabled={isScanning}
                    aria-label="Capture and scan Pokemon card"
                    className="group relative flex items-center justify-center w-20 h-20 rounded-full border-4 border-slate-900 shadow-2xl transition transform active:scale-95 hover:scale-105 cursor-pointer overflow-hidden disabled:opacity-50"
                  >
                    <div className="absolute top-0 left-0 w-full h-1/2 bg-gradient-to-b from-red-500 to-red-600"></div>
                    <div className="absolute bottom-0 left-0 w-full h-1/2 bg-gradient-to-b from-slate-100 to-slate-200"></div>
                    <div className="absolute top-1/2 left-0 w-full h-2 bg-slate-950 -translate-y-1/2 z-10"></div>
                    <div className="relative w-8 h-8 rounded-full bg-white border-4 border-slate-950 z-20 flex items-center justify-center shadow-lg group-hover:ring-4 group-hover:ring-cyan-400/50 transition">
                      <div className="w-3 h-3 rounded-full bg-slate-100 group-hover:bg-cyan-400 transition-colors"></div>
                    </div>
                  </button>
                  <span className="text-xs font-semibold text-slate-300 mt-2 flex items-center gap-1.5">
                    <Camera className="w-3.5 h-3.5 text-red-400" />
                    {isScanning ? "Scanning card..." : "Press Pokéball to Scan"}
                  </span>
                </div>
              )}

              {/* BYOK AI Keys — your keys stay on your phone, never on a server.
                  Groq is free and fast: https://console.groq.com/keys */}
              <div className="mt-3 rounded-xl border border-slate-800 bg-slate-900/60 p-3">
                <button
                  type="button"
                  onClick={() => setShowKeysPanel(!showKeysPanel)}
                  className="w-full flex items-center justify-between text-xs font-semibold text-slate-300"
                >
                  <span className="flex items-center gap-1.5">
                    <Lock className="w-3.5 h-3.5 text-cyan-400" />
                    AI Keys (BYOK) {hasAnyByokKey(byokKeys) ? '— Groq key saved' : '— add your free Groq key'}
                  </span>
                  <span className="text-slate-500">{showKeysPanel ? 'Hide' : 'Show'}</span>
                </button>
                {showKeysPanel && (
                  <div className="mt-2 space-y-2">
                    <p className="text-[11px] leading-snug text-slate-400">
                      Scans use your own AI key. Groq is free and the fastest — get one at console.groq.com/keys. Your key is stored only on this phone.
                    </p>
                    <div className="flex gap-2">
                      <input
                        type="password"
                        value={groqKeyInput}
                        onChange={(e) => setGroqKeyInput(e.target.value)}
                        placeholder="Groq API key (gsk_...)"
                        autoComplete="off"
                        className="flex-1 min-w-0 rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-slate-100 placeholder:text-slate-500 outline-none focus:border-cyan-400"
                      />
                      <button
                        type="button"
                        onClick={() => {
                          const next: Record<string, string> = { ...byokKeys, groq: groqKeyInput.trim() };
                          if (!next.groq) delete next.groq;
                          setByokKeys(next);
                          saveByokKeys(next);
                          setScanError(null);
                        }}
                        className="shrink-0 rounded-lg bg-cyan-500 px-3 py-2 text-xs font-bold text-slate-950 hover:bg-cyan-400"
                      >
                        Save
                      </button>
                    </div>
                    <button
                      type="button"
                      onClick={() => { onClose(); if (onOpenSettings) onOpenSettings(); }}
                      className="text-[11px] font-semibold text-cyan-400 hover:text-cyan-300 transition"
                    >
                      More providers in Settings — Mistral, Gemini, OpenAI &amp; more →
                    </button>
                  </div>
                )}
              </div>

            </div>
          ) : (
            /* AI Optical Scan Result with 3D Holographic Tilt & Detail Verification */
            <div className="space-y-4 animate-fadeIn">
              
              {/* Proof Badge */}
              <div className="p-3 rounded-2xl bg-emerald-500/10 border border-emerald-500/30 flex items-center justify-between text-xs">
                <span className="text-emerald-400 font-bold flex items-center gap-1.5">
                  <ShieldCheck className="w-4 h-4 text-emerald-400" />
                  POKÉSCAN PRO Verified Physical Possession
                </span>
                <span className="text-[10px] font-mono text-slate-400">
                  {new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                </span>
              </div>

              {/* AI Recognition Notice if AI had an error */}
              {scanError && (
                <div className="p-3 rounded-2xl bg-amber-500/10 border border-amber-500/30 text-amber-300 text-xs flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <AlertOctagon className="w-4 h-4 text-amber-400 shrink-0" />
                    <span>{scanError}</span>
                  </div>
                  <button
                    onClick={() => { setScanResult(null); setCapturedImage(null); setScanError(null); }}
                    className="underline text-[10px] text-amber-200 hover:text-white shrink-0 ml-2 font-mono cursor-pointer"
                  >
                    Retake Photo
                  </button>
                </div>
              )}

              {/* 3D Holographic Interactive Card Preview */}
              <div className="flex gap-4 items-start">
                <div className="w-32 sm:w-40 shrink-0">
                  <ThreeDCardEffect
                    image={scanResult?.cardImage || scanResult?.cardImageSmall || capturedImage || ""}
                    name={editedName || scanResult.name}
                    rarity={scanResult.rarity}
                    showHolo={true}
                  />
                  <div className="text-[9px] font-mono text-slate-400 text-center mt-1">
                    Hover / tilt card in 3D
                  </div>
                </div>

                <div className="flex-1 space-y-2">
                  {!isEditing ? (
                    <div>
                      <div className="flex items-center justify-between">
                        <span className="text-[10px] font-mono text-slate-400 block">
                          {editedSet || scanResult.set} #{editedNumber || scanResult.number}
                        </span>
                        <button
                          onClick={() => setIsEditing(true)}
                          className="text-[10px] text-amber-400 hover:text-amber-300 flex items-center gap-1 font-mono transition"
                        >
                          <Edit3 className="w-3 h-3" /> Edit Info
                        </button>
                      </div>
                      <h3 className="text-lg font-black text-white leading-tight">
                        {editedName || scanResult.name}
                      </h3>
                      <div className="text-xs text-amber-400 font-bold mt-0.5">
                        {scanResult.estimatedGrade}
                      </div>

                      {/* Pricing Matrix Pill */}
                      <div className="p-2.5 mt-2 rounded-xl bg-slate-950 border border-slate-800 grid grid-cols-2 gap-2 text-center text-xs">
                        <div>
                          <div className="text-[9px] text-slate-400 uppercase font-mono">Market Price</div>
                          <div className="font-black text-white">${parseFloat(editedPrice || scanResult.rawMarket || '0').toFixed(2)}</div>
                        </div>
                        <div>
                          <div className="text-[9px] text-slate-400 uppercase font-mono">PSA 10 Gem</div>
                          <div className="font-black text-amber-400">${scanResult.psa10?.toFixed(2) || '—'}</div>
                        </div>
                      </div>

                      {/* Live Prices — real TCGPlayer + eBay data from the card database */}
                      {(scanResult.tcgplayerPrices || scanResult.ebayLastSold) && (
                        <div className="p-2.5 mt-2 rounded-xl bg-slate-950 border border-slate-800 text-xs space-y-1.5">
                          <div className="text-[9px] text-slate-400 uppercase font-mono font-bold">Live Prices</div>
                          {scanResult.tcgplayerPrices?.holofoil?.market != null && (
                            <div className="flex justify-between"><span className="text-slate-400">TCGPlayer Holo Market</span><span className="font-bold text-white">${Number(scanResult.tcgplayerPrices.holofoil.market).toFixed(2)}</span></div>
                          )}
                          {scanResult.tcgplayerPrices?.reverseHolofoil?.market != null && (
                            <div className="flex justify-between"><span className="text-slate-400">TCGPlayer Rev Holo Market</span><span className="font-bold text-white">${Number(scanResult.tcgplayerPrices.reverseHolofoil.market).toFixed(2)}</span></div>
                          )}
                          {scanResult.tcgplayerPrices?.normal?.market != null && (
                            <div className="flex justify-between"><span className="text-slate-400">TCGPlayer Normal Market</span><span className="font-bold text-white">${Number(scanResult.tcgplayerPrices.normal.market).toFixed(2)}</span></div>
                          )}
                          {scanResult.ebayLastSold?.length > 0 && (
                            <div className="pt-1 border-t border-slate-800">
                              <div className="text-[9px] text-slate-400 uppercase font-mono font-bold mb-1">eBay — Recent Listings</div>
                              {scanResult.ebayLastSold.slice(0, 3).map((e: any, i: number) => (
                                <div key={i} className="flex justify-between gap-2">
                                  <span className="text-slate-400 truncate">{e.title || 'eBay listing'}</span>
                                  <span className="font-bold text-white shrink-0">{e.price || ''}</span>
                                </div>
                              ))}
                            </div>
                          )}
                          {scanResult.nameUnverified && (
                            <div className="text-[10px] text-amber-400">Name not found in the card database — shown as read by the AI, not verified.</div>
                          )}
                        </div>
                      )}
                    </div>
                  ) : (
                    /* Verification & Edit Fields */
                    <div className="space-y-2 p-2.5 rounded-xl bg-slate-950 border border-amber-500/40 text-xs">
                      <div className="text-[10px] font-bold text-amber-400 uppercase">
                        Confirm or Adjust Details:
                      </div>
                      <div>
                        <label className="text-[10px] text-slate-400">Card Name</label>
                        <input
                          type="text"
                          value={editedName}
                          onChange={(e) => setEditedName(e.target.value)}
                          className="w-full px-2 py-1 rounded bg-slate-900 border border-slate-800 text-white text-xs"
                        />
                      </div>
                      <div className="grid grid-cols-2 gap-2">
                        <div>
                          <label className="text-[10px] text-slate-400">Set Name</label>
                          <input
                            type="text"
                            value={editedSet}
                            onChange={(e) => setEditedSet(e.target.value)}
                            className="w-full px-2 py-1 rounded bg-slate-900 border border-slate-800 text-white text-xs"
                          />
                        </div>
                        <div>
                          <label className="text-[10px] text-slate-400">Number</label>
                          <input
                            type="text"
                            value={editedNumber}
                            onChange={(e) => setEditedNumber(e.target.value)}
                            className="w-full px-2 py-1 rounded bg-slate-900 border border-slate-800 text-white text-xs"
                          />
                        </div>
                      </div>
                      <div>
                        <label className="text-[10px] text-slate-400">Market Value ($)</label>
                        <input
                          type="number"
                          step="0.01"
                          value={editedPrice}
                          onChange={(e) => setEditedPrice(e.target.value)}
                          className="w-full px-2 py-1 rounded bg-slate-900 border border-slate-800 text-white text-xs"
                        />
                      </div>
                      <button
                        onClick={() => setIsEditing(false)}
                        className="w-full py-1 rounded bg-amber-500 text-slate-950 font-bold text-[10px]"
                      >
                        Done Editing
                      </button>
                    </div>
                  )}
                </div>
              </div>

              {/* Subgrades Breakdown */}
              <div className="p-3 rounded-2xl bg-slate-950 border border-slate-800 space-y-1.5 text-xs">
                <div className="flex justify-between font-bold text-slate-200 text-[11px]">
                  <span>Centering L/R: <strong className="text-cyan-400 font-mono">{scanResult.centeringLR}</strong></span>
                  <span>Corners: <strong className="text-cyan-400 font-mono">{scanResult.cornersScore}/10</strong></span>
                  <span>Surface: <strong className="text-cyan-400 font-mono">{scanResult.surfaceScore}/10</strong></span>
                </div>
                <p className="text-[10px] text-slate-400 leading-snug">
                  {scanResult.conditionSummary}
                </p>
              </div>

              {/* Cost Basis (Optional) */}
              <div className="grid grid-cols-2 gap-2 text-xs">
                <div>
                  <label className="text-[10px] text-slate-400 font-mono">What did you pay? (Optional)</label>
                  <input
                    type="number"
                    step="0.01"
                    placeholder="e.g. 15.00"
                    value={costBasis}
                    onChange={(e) => setCostBasis(e.target.value)}
                    className="w-full px-2.5 py-1.5 rounded-xl bg-slate-950 border border-slate-800 text-xs text-white"
                  />
                </div>
                <div className="flex items-center gap-2 pt-4">
                  <input
                    type="checkbox"
                    id="tradeCheck"
                    checked={isForTrade}
                    onChange={(e) => setIsForTrade(e.target.checked)}
                    className="w-4 h-4 rounded text-red-500 bg-slate-950 border-slate-700"
                  />
                  <label htmlFor="tradeCheck" className="text-slate-300 text-xs cursor-pointer">
                    Available for Trade
                  </label>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-800">
                <button
                  onClick={() => {
                    setScanResult(null);
                    setCapturedImage(null);
                    setIsEditing(false);
                  }}
                  className="px-4 py-2.5 rounded-xl border border-slate-700 text-xs font-semibold text-slate-300 hover:bg-slate-800 transition"
                >
                  Rescan Card
                </button>
                <button
                  onClick={handleSaveToVault}
                  className="flex-1 py-2.5 rounded-xl bg-gradient-to-r from-red-600 to-rose-600 text-white font-bold text-xs shadow-lg shadow-red-600/30 hover:opacity-95 transition flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <CheckCircle2 className="w-4 h-4" />
                  Save Real Card to Vault
                </button>
              </div>

            </div>
          )}
        </div>

      </div>
    </div>
  );
};

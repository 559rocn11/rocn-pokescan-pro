import React, { useState, useRef, useEffect } from 'react';
import { Camera, X, Zap, RotateCcw, Sparkles, CheckCircle2, ShieldCheck, Flame, AlertOctagon, Lock, Edit3 } from 'lucide-react';
import confetti from 'canvas-confetti';
import { PokemonCard } from '../types/pokemon';
import { CameraPermissionPrompt } from './CameraPermissionPrompt';
import { ThreeDCardEffect } from './ThreeDCardEffect';
import { loadByokKeys, saveByokKeys, hasAnyByokKey } from '../utils/byok';

// Translate a worker scan failure into plain language + the next step.
function describeScanFailure(json: any): string {
  const raw = String(json?.error || '');
  const detail = Array.isArray(json?.failures) && json.failures.length ? ` (${json.failures[0]})` : '';
  if (raw.includes('BYOK_REQUIRED')) return 'No AI provider key is saved. Add your free Groq key below, or add one in Settings, then scan again.';
  if (raw.includes('All providers failed')) return `All AI providers failed.${detail} Check your keys in Settings, or add another provider key (Groq is free at console.groq.com), then try again.`;
  if (raw.includes('Failed to fetch')) return 'Could not reach the scan server. Check your connection and try again.';
  return raw || 'Failed to identify card with AI vision. Re-align the card so it fills the frame, then try again.';
}

interface LivePackScannerModalProps {
  isOpen: boolean;
  onClose: () => void;
  onAddCardToVault: (card: PokemonCard) => void;
  onOpenSettings?: () => void;
}

export const LivePackScannerModal: React.FC<LivePackScannerModalProps> = ({
  isOpen,
  onClose,
  onAddCardToVault,
  onOpenSettings
}) => {
  const [cameraActive, setCameraActive] = useState<boolean>(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [isRequestingCamera, setIsRequestingCamera] = useState<boolean>(false);
  const [torchOn, setTorchOn] = useState<boolean>(false);
  const [facingMode, setFacingMode] = useState<'environment' | 'user'>('environment');
  
  // Pack session states
  const [sessionPullsCount, setSessionPullsCount] = useState<number>(0);
  const [isScanning, setIsScanning] = useState<boolean>(false);
  const [statusMessage, setStatusMessage] = useState<string>('Ready to scan real card pull');
  const [scanError, setScanError] = useState<string | null>(null);

  // BYOK keys (stored on this device only). Groq is free and fast.
  const [byokKeys, setByokKeys] = useState<Record<string, string>>(() => loadByokKeys());
  const [groqKeyInput, setGroqKeyInput] = useState<string>(() => loadByokKeys().groq || '');
  const [showKeysPanel, setShowKeysPanel] = useState<boolean>(() => !hasAnyByokKey(loadByokKeys()));
  const [capturedImage, setCapturedImage] = useState<string | null>(null);
  
  // RARE HIT INTERCEPTOR STATE ("BING! RARE!")
  const [rareHitIntercepted, setRareHitIntercepted] = useState<boolean>(false);
  const [currentScannedResult, setCurrentScannedResult] = useState<any | null>(null);
  const [autoHaltEnabled, setAutoHaltEnabled] = useState<boolean>(true);

  // Edit / verification fields on rare hit
  const [editName, setEditName] = useState<string>('');
  const [editSet, setEditSet] = useState<string>('');
  const [editPrice, setEditPrice] = useState<string>('');
  const [isEditingHit, setIsEditingHit] = useState<boolean>(false);

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const audioContextRef = useRef<AudioContext | null>(null);

  // Play "BING!" chime sound for rare hits
  const playRareBingSound = () => {
    try {
      const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
      if (!AudioContextClass) return;
      const ctx = audioContextRef.current || new AudioContextClass();
      audioContextRef.current = ctx;

      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      // Crisp chime sound: 880Hz (A5) -> 1760Hz (A6)
      osc.frequency.setValueAtTime(880, ctx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(1760, ctx.currentTime + 0.15);

      gain.gain.setValueAtTime(0.35, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.65);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 0.65);
    } catch (e) {
      console.warn("Audio chime unavailable:", e);
    }
  };

  // Start Camera
  const startCamera = async () => {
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
      setCameraError(err.message || "Camera permission is required to scan physical packs. Please grant access in your browser or phone settings.");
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
      startCamera();
      setRareHitIntercepted(false);
      setCurrentScannedResult(null);
      setIsEditingHit(false);
    } else {
      stopCamera();
    }
    return () => {
      stopCamera();
    };
  }, [isOpen, facingMode]);

  // Scan current card in live camera view
  const handleScanCardPull = async () => {
    if (isScanning) return;
    setIsScanning(true);
    setScanError(null);
    setStatusMessage('Scanning physical card in camera...');

    let imagePayload: string | undefined = undefined;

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
        imagePayload = canvas.toDataURL('image/jpeg', 0.8);
        setCapturedImage(imagePayload);
      }
    } else {
      // No fake/test image. If the camera isn't ready, stop and say so —
      // a stock Pikachu is worse than no result.
      setIsScanning(false);
      setStatusMessage('Camera is not ready yet. Wait for the live preview, then tap again.');
      return;
    }

    // BYOK: the scan needs the user's own provider key (Groq is free).
    // Read keys fresh from storage at scan time so a key saved moments ago
    // is picked up even if this scanner was already open.
    const freshKeys = loadByokKeys();
    if (Object.keys(freshKeys).length) setByokKeys(freshKeys);
    if (!hasAnyByokKey(freshKeys)) {
      setIsScanning(false);
      setStatusMessage('Add your Groq API key below (free at console.groq.com) to scan. No key is stored on any server — it stays on your phone.');
      setShowKeysPanel(true);
      return;
    }

    let scanAbortTimer: ReturnType<typeof setTimeout> | undefined;
    try {
      const scanAbort = new AbortController();
      scanAbortTimer = setTimeout(() => scanAbort.abort(), 30000);
      const res = await fetch('/api/scan-card', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          imageBase64: imagePayload,
          providerKeys: loadByokKeys()
        }),
        signal: scanAbort.signal
      });
      const json = await res.json().catch(() => null);
      if (!json) throw new Error('The scan server returned an unreadable reply. Check your connection and try again.');

      if (json.success && json.data) {
        setScanError(null);
        const data = json.data;
        setCurrentScannedResult(data);
        setEditName(data.name || 'Pack Pull');
        setEditSet(data.set || 'Pokemon TCG');
        setEditPrice(data.rawMarket ? data.rawMarket.toString() : '10.00');

        const isRareHit = (
          data.pullScore >= 80 ||
          data.rawMarket >= 25 ||
          (data.rarity && (
            data.rarity.toLowerCase().includes('special') ||
            data.rarity.toLowerCase().includes('secret') ||
            data.rarity.toLowerCase().includes('illustration') ||
            data.rarity.toLowerCase().includes('hyper') ||
            data.rarity.toLowerCase().includes('ultra')
          ))
        );

        // Check if we should trigger the RARE HIT INTERCEPTOR ("BING! RARE!")
        if (isRareHit && autoHaltEnabled) {
          playRareBingSound();
          confetti({
            particleCount: 90,
            spread: 80,
            origin: { y: 0.55 }
          });
          setRareHitIntercepted(true);
          setStatusMessage('BING! RARE HIT DETECTED! STOP FLIPPING!');
        } else {
          // Regular card pull cataloged directly to vault
          saveCardToVaultDirect(data);
          setStatusMessage(`Cataloged: ${data.name}`);
        }
      } else {
        throw new Error(describeScanFailure(json));
      }
    } catch (err: any) {
      console.warn("Scan processing notice:", err);
      // A failed scan NEVER silently resets: the error stays on screen in
      // the camera view (see the scanError banner below). Nothing is saved.
      const rawMsg = err?.message || 'Could not identify card';
      const msg =
        err?.name === 'AbortError'
          ? 'Scan timed out after 30 seconds — the AI provider did not answer in time. Check your connection and try again, or add a second provider key in Settings.'
          : rawMsg.includes('Failed to fetch')
            ? 'Could not reach the scan server. Check your connection and try again.'
            : rawMsg;
      setScanError(msg);
      setStatusMessage('Scan failed — nothing was saved.');
    } finally {
      if (scanAbortTimer) clearTimeout(scanAbortTimer);
      setIsScanning(false);
    }
  };

  const saveCardToVaultDirect = (scanData: any, useEditedValues = false) => {
    // NEVER auto-save a card the AI could not identify. An unreadable scan
    // used to be saved anyway with invented defaults ("Surging Sparks" set,
    // "001" number) — that is how the vault filled with identical cards
    // that were never real pulls. Unidentified = not saved, error shown.
    const saveName = String(useEditedValues ? (editName || scanData.name) : scanData.name || '').trim();
    if (!saveName || saveName.toLowerCase() === 'pokemon card' || (scanData as any).nameUnverified) {
      setScanError('Could not identify this card — nothing was saved to the vault. Re-align the card so it fills the frame, then scan again.');
      setStatusMessage('Card not identified — not saved.');
      return;
    }
    const saveSet = String(useEditedValues ? (editSet || scanData.set) : scanData.set || '').trim();
    const rawPrice = useEditedValues
      ? (editPrice ? parseFloat(editPrice) : (typeof scanData.rawMarket === 'number' ? scanData.rawMarket : 0))
      : (typeof scanData.rawMarket === 'number' ? scanData.rawMarket : 0);
    const finalPrice = Number.isFinite(rawPrice) ? rawPrice : 0;

    const newCard: PokemonCard = {
      id: `pack-pull-${Date.now()}`,
      name: saveName,
      set: saveSet || "Unknown Set",
      number: scanData.number || "",
      rarity: scanData.rarity || "Rare",
      releaseYear: scanData.year || 2024,
      image: scanData.cardImage || scanData.cardImageSmall || capturedImage || "",
      variant: scanData.variant || "Holo",
      isSlab: false,
      condition: scanData.gradeNumber >= 9.5 ? "MINT" : "NEAR_MINT",
      conditionScores: {
        centeringLR: scanData.centeringLR || "51/49",
        centeringTB: scanData.centeringTB || "50/50",
        corners: scanData.cornersScore || 9.5,
        edges: scanData.edgesScore || 9.5,
        surface: scanData.surfaceScore || 10,
        estimatedGrade: scanData.estimatedGrade || "Ungraded — not assessed",
        gradeNumber: scanData.gradeNumber || 0,
        conditionSummary: scanData.conditionSummary || "Pack pull — condition not assessed."
      },
      prices: {
        rawMarket: finalPrice,
        rawNearMint: finalPrice,
        psa10: scanData.psa10 || (finalPrice ? finalPrice * 3 : 0),
        psa9: scanData.psa9 || (finalPrice ? finalPrice * 1.3 : 0)
      },
      pullScore: scanData.pullScore || 0,
      estimatedOdds: scanData.estimatedOdds,
      tags: ["Real Pack Pull", "Camera Verified Live Pull", saveSet || "Pack Opening"],
      forTrade: false,
      dateAdded: new Date().toISOString().split('T')[0],
      notes: "Scanned directly from physical pack opening tonight via POKEroc camera!"
    };

    onAddCardToVault(newCard);
    setSessionPullsCount(prev => prev + 1);
  };

  const handleConfirmRareHit = () => {
    if (currentScannedResult) {
      saveCardToVaultDirect(currentScannedResult, true);
    }
    setRareHitIntercepted(false);
    setCurrentScannedResult(null);
    setIsEditingHit(false);
    setStatusMessage('Rare hit saved to vault! Ready for next card pull.');
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/95 backdrop-blur-md p-2 sm:p-4 overflow-y-auto">
      <div className="relative w-full max-w-lg bg-slate-900 border border-slate-800 rounded-3xl overflow-hidden shadow-2xl flex flex-col my-auto max-h-[96vh]">
        
        {/* Top Header */}
        <div className="flex items-center justify-between px-4 sm:px-5 py-3.5 border-b border-slate-800 bg-slate-950/80">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-2xl bg-red-500/20 text-red-400 border border-red-500/30">
              <Camera className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-sm sm:text-base font-bold text-white flex items-center gap-2">
                POKÉSCAN PRO Live Pack Ripper
                <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-300 border border-amber-500/30">
                  {sessionPullsCount} Pulled Tonight
                </span>
              </h2>
              <p className="text-[11px] text-slate-400">Camera-only real pack opening • Automatic Rare Halt</p>
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              onClick={() => setAutoHaltEnabled(!autoHaltEnabled)}
              className={`px-2.5 py-1 rounded-xl text-[11px] font-semibold border flex items-center gap-1 transition ${
                autoHaltEnabled
                  ? 'bg-amber-500/20 text-amber-300 border-amber-500/40'
                  : 'bg-slate-950 text-slate-400 border-slate-800'
              }`}
              title="Automatically stop flipping on Rare pull"
            >
              <span>Rare Halt: {autoHaltEnabled ? 'ON' : 'OFF'}</span>
            </button>

            <button
              onClick={onClose}
              aria-label="Close physical pack scanner"
              className="p-1.5 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800 transition"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="p-4 sm:p-5 overflow-y-auto space-y-4">
          
          {/* RARE HIT INTERCEPTOR POPUP ("BING! RARE!") WITH 3D HOLO TILT */}
          {rareHitIntercepted && currentScannedResult ? (
            <div className="p-5 rounded-3xl bg-gradient-to-br from-amber-950/90 via-slate-900 to-slate-950 border-2 border-amber-500/80 shadow-[0_0_50px_rgba(245,158,11,0.3)] animate-fadeIn space-y-4">
              
              <div className="flex items-center justify-between border-b border-amber-500/30 pb-3">
                <div className="flex items-center gap-2.5">
                  <div className="p-2 rounded-xl bg-amber-500 text-slate-950 font-black animate-bounce">
                    <AlertOctagon className="w-5 h-5" />
                  </div>
                  <div>
                    <span className="text-[10px] font-mono font-bold text-amber-400 uppercase tracking-widest">
                      BING! RARE HIT DETECTED!
                    </span>
                    <h3 className="text-lg sm:text-xl font-black text-white leading-tight">
                      STOP! Pulled: {editName || currentScannedResult.name}!
                    </h3>
                  </div>
                </div>

                <div className="text-right">
                  <div className="text-[9px] uppercase font-mono text-slate-400">Raw Value</div>
                  <div className="text-xl font-black text-emerald-400 font-mono">
                    ${parseFloat(editPrice || currentScannedResult.rawMarket || '0').toFixed(2)}
                  </div>
                </div>
              </div>

              {/* Card visual in 3D & condition analysis */}
              <div className="flex gap-4 items-center">
                <div className="w-32 sm:w-36 shrink-0">
                  <ThreeDCardEffect
                    image={currentScannedResult.cardImage || currentScannedResult.cardImageSmall || capturedImage || currentScannedResult.image}
                    name={editName || currentScannedResult.name}
                    rarity={currentScannedResult.rarity}
                    showHolo={true}
                  />
                  <div className="text-[9px] font-mono text-amber-300/80 text-center mt-1">
                    3D Holo Preview
                  </div>
                </div>

                <div className="flex-1 space-y-2 text-xs">
                  {!isEditingHit ? (
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between">
                        <span className="text-slate-400 text-[10px] font-mono">{editSet || currentScannedResult.set}</span>
                        <button
                          onClick={() => setIsEditingHit(true)}
                          className="text-[10px] text-amber-400 hover:text-amber-300 font-mono flex items-center gap-1"
                        >
                          <Edit3 className="w-3 h-3" /> Adjust
                        </button>
                      </div>
                      <div className="p-2.5 rounded-xl bg-slate-950/80 border border-slate-800 space-y-1">
                        <div className="flex items-center justify-between">
                          <span className="font-bold text-white flex items-center gap-1">
                            <ShieldCheck className="w-3.5 h-3.5 text-cyan-400" />
                            Optical Check
                          </span>
                          <span className="font-mono text-cyan-400 font-bold text-[11px]">
                            {currentScannedResult.estimatedGrade}
                          </span>
                        </div>

                        <div className="grid grid-cols-2 gap-1.5 text-center text-[10px]">
                          <div className="p-1 rounded bg-slate-900 border border-slate-800">
                            <div className="text-slate-400">Centering</div>
                            <div className="font-bold text-white">{currentScannedResult.centeringLR || "51/49"}</div>
                          </div>
                          <div className="p-1 rounded bg-slate-900 border border-slate-800">
                            <div className="text-slate-400">PSA 10 Est.</div>
                            <div className="font-bold text-amber-400">${currentScannedResult.psa10?.toFixed(2) || (parseFloat(editPrice || '10') * 3).toFixed(2)}</div>
                          </div>
                        </div>
                      </div>
                    </div>
                  ) : (
                    /* Inline quick edit */
                    <div className="space-y-1.5 p-2 rounded-xl bg-slate-950 border border-amber-500/40">
                      <div>
                        <label className="text-[9px] text-slate-400">Card Name</label>
                        <input
                          type="text"
                          value={editName}
                          onChange={(e) => setEditName(e.target.value)}
                          className="w-full px-2 py-0.5 rounded bg-slate-900 text-white text-xs border border-slate-800"
                        />
                      </div>
                      <div className="grid grid-cols-2 gap-1.5">
                        <div>
                          <label className="text-[9px] text-slate-400">Set</label>
                          <input
                            type="text"
                            value={editSet}
                            onChange={(e) => setEditSet(e.target.value)}
                            className="w-full px-2 py-0.5 rounded bg-slate-900 text-white text-xs border border-slate-800"
                          />
                        </div>
                        <div>
                          <label className="text-[9px] text-slate-400">Price ($)</label>
                          <input
                            type="number"
                            value={editPrice}
                            onChange={(e) => setEditPrice(e.target.value)}
                            className="w-full px-2 py-0.5 rounded bg-slate-900 text-white text-xs border border-slate-800"
                          />
                        </div>
                      </div>
                      <button
                        onClick={() => setIsEditingHit(false)}
                        className="w-full py-0.5 rounded bg-amber-500 text-slate-950 text-[10px] font-bold"
                      >
                        Done
                      </button>
                    </div>
                  )}

                  <p className="text-[11px] text-slate-300">
                    {currentScannedResult.conditionSummary || "Pack-fresh rare card!"}
                  </p>
                </div>
              </div>

              {/* Actions */}
              <div className="flex items-center justify-end gap-2 pt-2 border-t border-amber-500/20">
                <button
                  onClick={() => setRareHitIntercepted(false)}
                  className="px-3.5 py-2 rounded-xl border border-slate-700 text-xs font-semibold text-slate-300 hover:bg-slate-800 transition"
                >
                  Rescan
                </button>
                <button
                  onClick={handleConfirmRareHit}
                  className="flex-1 py-2.5 rounded-xl bg-gradient-to-r from-amber-500 to-yellow-500 text-slate-950 font-black text-xs shadow-lg shadow-amber-500/30 hover:opacity-95 transition flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <CheckCircle2 className="w-4 h-4 text-slate-950" />
                  Save Hit to Vault &amp; Continue Pack
                </button>
              </div>

            </div>
          ) : (
            /* Camera Viewport */
            <div className="space-y-4">
              
              {!cameraActive && cameraError ? (
                <CameraPermissionPrompt
                  onGrantPermission={startCamera}
                  permissionError={cameraError}
                  isRequesting={isRequestingCamera}
                />
              ) : (
                <div className="relative aspect-3/4 sm:aspect-4/3 w-full bg-slate-950 rounded-2xl overflow-hidden border border-slate-800 flex items-center justify-center shadow-inner">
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
                      <p className="text-xs text-slate-400">Starting pack-opening camera stream...</p>
                    </div>
                  )}

                  {/* Reticle Guide Overlay */}
                  <div className="pointer-events-none absolute inset-0 flex items-center justify-center p-4">
                    <div className="relative w-full max-w-[260px] aspect-5/7 border-2 border-dashed border-red-500/80 rounded-2xl flex flex-col justify-between p-3">
                      <div className="flex justify-between items-center text-[10px] font-mono text-red-400 font-bold bg-slate-950/80 px-2 py-0.5 rounded backdrop-blur">
                        <span>PULL RETICLE</span>
                        <span>AUTO-HALT ON</span>
                      </div>

                      {isScanning && (
                        <div className="absolute left-0 right-0 h-1 bg-gradient-to-r from-transparent via-cyan-400 to-transparent shadow-[0_0_15px_#22d3ee] animate-bounce"></div>
                      )}

                      <div className="flex justify-between items-center text-[10px] font-mono text-cyan-300 font-bold bg-slate-950/80 px-2 py-0.5 rounded backdrop-blur self-center">
                        {isScanning ? statusMessage : "FLIP CARD OVER RETICLE"}
                      </div>
                    </div>
                  </div>

                  {/* Camera controls */}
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

                  {/* Proof tag indicator */}
                  <div className="absolute bottom-3 left-3 flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-950/80 border border-slate-800 text-[10px] font-mono text-emerald-400 backdrop-blur">
                    <Lock className="w-3 h-3" />
                    POKEroc Live Verified
                  </div>
                </div>
              )}

              {/* Shutter Button */}
              {(!cameraError || cameraActive) && (
                <div className="flex flex-col items-center justify-center pt-2">
                  <button
                    onClick={handleScanCardPull}
                    disabled={isScanning}
                    aria-label="Scan Current Physical Card Pull"
                    className="group relative flex items-center justify-center w-20 h-20 rounded-full border-4 border-slate-900 shadow-2xl transition transform hover:scale-105 active:scale-95 cursor-pointer overflow-hidden disabled:opacity-50"
                  >
                    <div className="absolute top-0 left-0 w-full h-1/2 bg-gradient-to-b from-red-500 to-red-600"></div>
                    <div className="absolute bottom-0 left-0 w-full h-1/2 bg-gradient-to-b from-slate-100 to-slate-200"></div>
                    <div className="absolute top-1/2 left-0 w-full h-2 bg-slate-950 -translate-y-1/2 z-10"></div>
                    <div className="relative w-8 h-8 rounded-full bg-white border-4 border-slate-950 z-20 flex items-center justify-center shadow-lg group-hover:ring-4 group-hover:ring-amber-400/50 transition">
                      <div className="w-3 h-3 rounded-full bg-slate-200 group-hover:bg-amber-400 transition-colors animate-pulse"></div>
                    </div>
                  </button>
                  <span className="text-xs font-semibold text-slate-300 mt-2">
                    {isScanning ? "Scanning Card in Pack..." : "Tap Pokéball to Scan Card from Pack"}
                  </span>

              {/* Scan failure banner — shown persistently, not only while
                  scanning. The old statusMessage vanished the moment a
                  failed scan ended, so failures looked like silent resets. */}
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
                          setStatusMessage('Groq key saved. Ready to scan.');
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
              )}

            </div>
          )}

        </div>

      </div>
    </div>
  );
};

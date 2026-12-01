import React from 'react';
import { Camera, ShieldCheck, Lock, AlertCircle, RefreshCw } from 'lucide-react';

interface CameraPermissionPromptProps {
  onGrantPermission: () => void;
  permissionError: string | null;
  isRequesting: boolean;
}

export const CameraPermissionPrompt: React.FC<CameraPermissionPromptProps> = ({
  onGrantPermission,
  permissionError,
  isRequesting
}) => {
  return (
    <div className="flex flex-col items-center justify-center p-6 text-center max-w-sm mx-auto space-y-5 my-auto animate-fadeIn">
      {/* Pokeball Camera Aperture Graphic */}
      <div className="relative flex items-center justify-center w-24 h-24 rounded-full border-4 border-slate-900 bg-white overflow-hidden shadow-[0_0_35px_rgba(239,68,68,0.4)]">
        <div className="absolute top-0 left-0 w-full h-1/2 bg-gradient-to-b from-red-500 to-red-600"></div>
        <div className="absolute bottom-0 left-0 w-full h-1/2 bg-slate-100"></div>
        <div className="absolute top-1/2 left-0 w-full h-2 bg-slate-950 -translate-y-1/2 z-10"></div>
        <div className="relative w-9 h-9 rounded-full bg-white border-4 border-slate-950 z-20 flex items-center justify-center shadow-lg">
          <Camera className="w-4 h-4 text-slate-900" />
        </div>
      </div>

      <div className="space-y-2">
        <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-red-500/10 border border-red-500/30 text-red-400 text-xs font-semibold">
          <ShieldCheck className="w-3.5 h-3.5" />
          Proof of Physical Possession
        </div>
        <h3 className="text-xl font-black text-white tracking-tight">
          Camera Access Required
        </h3>
        <p className="text-xs text-slate-400 leading-relaxed">
          PokéScan Pro requires live camera access to scan your real cards, measure optical centering, and verify condition. Gallery photo uploads are disabled to prevent fake collections.
        </p>
      </div>

      {permissionError ? (
        <div className="w-full p-3.5 rounded-2xl bg-amber-500/10 border border-amber-500/30 text-amber-300 text-xs text-left space-y-1.5">
          <div className="flex items-center gap-1.5 font-bold">
            <AlertCircle className="w-4 h-4 shrink-0 text-amber-400" />
            Camera Permission Denied
          </div>
          <p className="text-[11px] text-amber-300/90">
            Please allow camera permissions in your browser or phone settings to scan real physical cards.
          </p>
          <button
            onClick={onGrantPermission}
            className="mt-2 w-full py-2 rounded-xl bg-amber-500 text-slate-950 font-bold text-xs flex items-center justify-center gap-1.5 hover:bg-amber-400 transition"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            Retry Camera Access
          </button>
        </div>
      ) : (
        <button
          onClick={onGrantPermission}
          disabled={isRequesting}
          className="w-full py-3.5 px-6 rounded-2xl bg-gradient-to-r from-red-600 via-rose-600 to-red-600 text-white font-black text-sm shadow-xl shadow-red-600/30 hover:scale-[1.02] active:scale-[0.98] transition flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
        >
          <Camera className="w-4 h-4" />
          {isRequesting ? 'Requesting Access...' : 'Allow Camera Access'}
        </button>
      )}

      <div className="flex items-center gap-1.5 text-[10px] text-slate-400 font-mono">
        <Lock className="w-3 h-3 text-emerald-400" />
        Strict Security: Zero gallery uploads permitted
      </div>
    </div>
  );
};

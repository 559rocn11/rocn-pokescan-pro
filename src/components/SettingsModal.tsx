import React, { useState, useEffect } from 'react';
import { X, KeyRound, ExternalLink, CheckCircle2, Eye, EyeOff, Trash2, ShieldCheck } from 'lucide-react';
import { loadByokKeys, saveByokKeys } from '../utils/byok';

// BYOK provider list — ONLY providers the worker can actually use to scan
// a card photo. Verified against the worker's provider registry
// (PROVIDERS in worker.ts): every entry here has vision: true.
// DeepSeek and Perplexity are text-only (vision: false) — they cannot read
// images, so they are deliberately NOT listed here.
interface VisionProvider {
  id: string;
  name: string;
  model: string;
  keyUrl: string;
  note: string;
  free: boolean;
}

const VISION_PROVIDERS: VisionProvider[] = [
  { id: 'groq', name: 'Groq', model: 'llama-4-scout', keyUrl: 'https://console.groq.com/keys', note: 'Free · Fastest', free: true },
  { id: 'cerebras', name: 'Cerebras', model: 'llama-4-scout', keyUrl: 'https://cloud.cerebras.ai/', note: 'Free', free: true },
  { id: 'google', name: 'Google Gemini', model: 'gemini-3.5-flash', keyUrl: 'https://aistudio.google.com/', note: 'Free tier', free: true },
  { id: 'mistral', name: 'Mistral', model: 'pixtral-12b-2409', keyUrl: 'https://console.mistral.ai/', note: 'Free tier', free: true },
  { id: 'sambanova', name: 'SambaNova', model: 'Llama-3.2-90B-Vision', keyUrl: 'https://cloud.sambanova.ai/', note: 'Free tier', free: true },
  { id: 'huggingface', name: 'Hugging Face', model: 'Llama-3.2-90B-Vision', keyUrl: 'https://huggingface.co/settings/tokens', note: 'Free tier', free: true },
  { id: 'openrouter', name: 'OpenRouter', model: 'gpt-4o', keyUrl: 'https://openrouter.ai/keys', note: 'One key, many models', free: false },
  { id: 'openai', name: 'OpenAI', model: 'gpt-4o', keyUrl: 'https://platform.openai.com/api-keys', note: '', free: false },
  { id: 'anthropic', name: 'Anthropic', model: 'claude-sonnet-4', keyUrl: 'https://console.anthropic.com/', note: '', free: false },
  { id: 'kimi', name: 'Kimi / Moonshot', model: 'moonshot-v1-8k-vision', keyUrl: 'https://platform.moonshot.ai/', note: '', free: false },
  { id: 'xai', name: 'xAI', model: 'grok-2-vision-1212', keyUrl: 'https://console.x.ai/', note: '', free: false },
  { id: 'together', name: 'Together', model: 'Llama-3.2-90B-Vision-Turbo', keyUrl: 'https://api.together.ai/', note: '', free: false },
  { id: 'cohere', name: 'Cohere', model: 'command-a-vision', keyUrl: 'https://dashboard.cohere.com/', note: '', free: false },
  { id: 'fireworks', name: 'Fireworks AI', model: 'llama-v3p2-90b-vision', keyUrl: 'https://fireworks.ai/', note: '', free: false },
  { id: 'replicate', name: 'Replicate', model: 'llama-3.2-90b-vision', keyUrl: 'https://replicate.com/account/api-tokens', note: '', free: false },
];

// The order the worker tries saved keys in (VISION_ORDER in worker.ts).
const TRY_ORDER = ['groq', 'cerebras', 'sambanova', 'openrouter', 'openai', 'anthropic', 'google', 'mistral', 'kimi', 'xai', 'together', 'cohere', 'fireworks', 'huggingface', 'replicate'];

interface SettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSaved?: () => void;
}

export const SettingsModal: React.FC<SettingsModalProps> = ({ isOpen, onClose, onSaved }) => {
  const [draft, setDraft] = useState<Record<string, string>>({});
  const [saved, setSaved] = useState<Record<string, string>>({});
  const [showKeys, setShowKeys] = useState<boolean>(false);
  const [justSaved, setJustSaved] = useState<boolean>(false);

  // Refresh from storage every time the modal opens.
  useEffect(() => {
    if (isOpen) {
      const keys = loadByokKeys();
      setDraft(keys);
      setSaved(keys);
      setJustSaved(false);
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const savedIds = Object.keys(saved);
  const savedInTryOrder = TRY_ORDER.filter((id) => saved[id]).map(
    (id) => VISION_PROVIDERS.find((p) => p.id === id)?.name || id,
  );
  const isDirty = JSON.stringify(draft) !== JSON.stringify(saved);

  const handleSave = () => {
    const clean: Record<string, string> = {};
    for (const [k, v] of Object.entries(draft)) {
      if (typeof v === 'string' && v.trim()) clean[k] = v.trim();
    }
    saveByokKeys(clean);
    setSaved(clean);
    setDraft(clean);
    setJustSaved(true);
    if (onSaved) onSaved();
    window.setTimeout(() => setJustSaved(false), 2500);
  };

  const handleRemove = (id: string) => {
    const next = { ...draft };
    delete next[id];
    setDraft(next);
    saveByokKeys(next);
    setSaved(next);
    if (onSaved) onSaved();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-slate-950/80 backdrop-blur-sm" onClick={onClose}>
      <div
        className="w-full max-w-lg max-h-[88vh] overflow-y-auto bg-slate-900 border border-slate-800 rounded-t-3xl sm:rounded-3xl shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="sticky top-0 z-10 flex items-center justify-between gap-3 px-5 py-4 bg-slate-900/95 backdrop-blur border-b border-slate-800">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-cyan-500/15 border border-cyan-500/30 flex items-center justify-center shrink-0">
              <KeyRound className="w-4.5 h-4.5 text-cyan-400" />
            </div>
            <div>
              <h2 className="text-base font-black text-white leading-tight">Settings — AI Keys</h2>
              <p className="text-[11px] text-slate-400 leading-tight">Bring your own key (BYOK)</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Settings"
            className="w-8 h-8 rounded-xl bg-slate-800 border border-slate-700 flex items-center justify-center text-slate-300 hover:text-white hover:border-slate-600 transition shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="px-5 py-4 space-y-4">
          {/* Explainer */}
          <p className="text-xs leading-relaxed text-slate-300">
            Scans use <span className="font-bold text-white">your own AI key</span> — add one to start.
            Groq is free and the fastest. Add a second key and scans fall back to it if the first one
            fails. Keys are stored only on this device, never on a server.
          </p>

          {/* Status */}
          <div className="flex items-center gap-2 px-3 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-xs">
            <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0" />
            {savedIds.length === 0 ? (
              <span className="text-slate-300">
                <span className="font-bold text-white">No keys saved yet.</span> Add your free Groq key below to start scanning.
              </span>
            ) : (
              <span className="text-slate-300">
                <span className="font-bold text-white">{savedIds.length} key{savedIds.length > 1 ? 's' : ''} saved.</span>
                {' '}Scans try: {savedInTryOrder.join(' → ')}.
              </span>
            )}
          </div>

          {/* Show / hide toggle */}
          <div className="flex items-center justify-end">
            <button
              type="button"
              onClick={() => setShowKeys(!showKeys)}
              className="flex items-center gap-1.5 text-[11px] font-semibold text-slate-400 hover:text-white transition"
            >
              {showKeys ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
              {showKeys ? 'Hide keys' : 'Show keys'}
            </button>
          </div>

          {/* Provider rows */}
          <div className="space-y-2.5">
            {VISION_PROVIDERS.map((p) => {
              const hasKey = !!saved[p.id];
              return (
                <div key={p.id} className="rounded-2xl border border-slate-800 bg-slate-950/60 p-3">
                  <div className="flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-bold text-white truncate">{p.name}</span>
                        {p.free && (
                          <span className="shrink-0 text-[9px] px-1.5 py-0.5 rounded-md bg-emerald-500/15 text-emerald-400 font-bold border border-emerald-500/30">
                            FREE
                          </span>
                        )}
                        {hasKey && (
                          <span className="shrink-0 flex items-center gap-1 text-[9px] px-1.5 py-0.5 rounded-md bg-cyan-500/15 text-cyan-300 font-bold border border-cyan-500/30">
                            <CheckCircle2 className="w-2.5 h-2.5" /> Saved
                          </span>
                        )}
                      </div>
                      <div className="text-[10px] font-mono text-slate-500 truncate">{p.model}</div>
                    </div>
                    <a
                      href={p.keyUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="shrink-0 flex items-center gap-1 text-[11px] font-semibold text-cyan-400 hover:text-cyan-300 transition"
                    >
                      Get a key <ExternalLink className="w-3 h-3" />
                    </a>
                  </div>
                  <div className="flex gap-2 mt-2">
                    <input
                      type={showKeys ? 'text' : 'password'}
                      value={draft[p.id] || ''}
                      onChange={(e) => setDraft({ ...draft, [p.id]: e.target.value })}
                      placeholder={hasKey ? 'Key saved — paste a new one to replace it' : `${p.name} API key`}
                      autoComplete="off"
                      className="flex-1 min-w-0 rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-xs text-slate-100 placeholder:text-slate-500 outline-none focus:border-cyan-400"
                    />
                    {hasKey && (
                      <button
                        type="button"
                        onClick={() => handleRemove(p.id)}
                        aria-label={`Remove ${p.name} key`}
                        title={`Remove ${p.name} key`}
                        className="shrink-0 w-9 rounded-lg border border-slate-700 bg-slate-900 flex items-center justify-center text-slate-400 hover:text-red-400 hover:border-red-500/40 transition"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                  {p.note && <p className="text-[10px] text-slate-500 mt-1.5">{p.note}</p>}
                </div>
              );
            })}
          </div>

          {/* Save */}
          <button
            type="button"
            onClick={handleSave}
            disabled={!isDirty && !justSaved}
            className={`w-full rounded-xl px-4 py-3 text-sm font-bold transition ${
              justSaved
                ? 'bg-emerald-500 text-slate-950'
                : isDirty
                  ? 'bg-cyan-500 text-slate-950 hover:bg-cyan-400'
                  : 'bg-slate-800 text-slate-500 cursor-default'
            }`}
          >
            {justSaved ? '✓ Keys saved' : isDirty ? 'Save keys' : 'Keys up to date'}
          </button>

          <p className="text-[11px] leading-relaxed text-slate-500">
            Only providers that can read a card photo are listed. DeepSeek and Perplexity are not
            shown — they are text-only and cannot scan cards.
          </p>
        </div>
      </div>
    </div>
  );
};

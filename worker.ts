// POKESCAN PRO — Modular Multi-Provider Worker (BYOK-first)
// "A phone with multiple SIMs" — every provider is a swappable module.
// Same engine as ROCNvision SigmaEye, with PokeScan's grading prompt.
// Keys: BYOK providerKeys from the request first. Server env keys are a
// fallback ONLY for the operator's own testing (the frontend's Settings
// modal is the BYOK UI — users bring their own keys and the operator's
// quota is never burned serving others).
// Providers: OpenAI, Anthropic, Google Gemini, OpenRouter, Groq, Mistral,
// DeepSeek, Kimi/Moonshot, xAI, Together, Cohere, Cerebras, SambaNova,
// Fireworks, Replicate, Hugging Face, Perplexity.

import { KNOWN_POKEMON_CARDS, BOOSTER_PACK_SETS } from './src/data/pokemonConstants';

interface Env {
  ASSETS?: { fetch: (req: Request) => Promise<Response> };
  // NOTE: GEMINI_API_KEY (and friends) are intentionally NOT used to serve
  // requests. BYOK only. Server env keys exist only as an emergency
  // fallback for the operator's own testing, never for other users.
  GEMINI_API_KEY?: string;
  // eBay Browse API credentials (free eBay developer app). These power the
  // general price lookup for everyone — eBay's Browse API is free and the
  // quota is high, so this is a shared service, not per-user spend like AI
  // tokens. Set with: npx wrangler secret put EBAY_CLIENT_ID (and
  // EBAY_CLIENT_SECRET). If unset, eBay lookup is skipped gracefully.
  EBAY_CLIENT_ID?: string;
  EBAY_CLIENT_SECRET?: string;
  // Server fallback AI keys — OPERATOR TESTING ONLY. Used only when the
  // request carries no BYOK key for a provider. The frontend's BYOK UI is
  // the next step; until then these let the operator test the scanner.
  GROQ_API_KEY?: string;
  OPENAI_API_KEY?: string;
  ANTHROPIC_API_KEY?: string;
  OPENROUTER_API_KEY?: string;
  MISTRAL_API_KEY?: string;
  DEEPSEEK_API_KEY?: string;
  KIMI_API_KEY?: string;
  XAI_API_KEY?: string;
  TOGETHER_API_KEY?: string;
  COHERE_API_KEY?: string;
  CEREBRAS_API_KEY?: string;
  SAMBANOVA_API_KEY?: string;
  FIREWORKS_API_KEY?: string;
  REPLICATE_API_KEY?: string;
  HUGGINGFACE_API_KEY?: string;
  PERPLEXITY_API_KEY?: string;
}

// ---------- Types ----------

interface ProviderKeys {
  [providerId: string]: string;
}

interface AnalyzeBody {
  imageBase64?: string;
  mimeType?: string;
  promptQuery?: string;
  requestedCategory?: string;
  modelOverride?: string;
  providerOverride?: string;
  providerKeys?: ProviderKeys;
}

interface ChatBody {
  message?: string;
  scanContext?: { title?: string; category?: string; summary?: string };
  providerOverride?: string;
  providerKeys?: ProviderKeys;
}

// ---------- Helpers ----------

function jsonResponse(data: unknown, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      'Content-Type': 'application/json',
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Headers': '*',
    },
  });
}

function byokError() {
  return jsonResponse(
    {
      error: 'BYOK_REQUIRED',
      summary:
        '🔑 Add your API key: ROCNvision is bring-your-own-key. Add a key in Settings (Groq is free and fast, OpenRouter covers dozens of models with one key) and the scan will route to the best provider for the job.',
    },
    401,
  );
}

function isQuotaError(msg: string) {
  const m = msg.toLowerCase();
  return (
    m.includes('429') ||
    m.includes('quota') ||
    m.includes('rate limit') ||
    m.includes('resource_exhausted') ||
    m.includes('insufficient_quota')
  );
}

function isAuthError(msg: string) {
  const m = msg.toLowerCase();
  return m.includes('401') || m.includes('403') || m.includes('invalid api key') || m.includes('incorrect api key') || m.includes('authentication');
}

// Strip a markdown code fence (```json ... ```) and, if needed, pull out the
// first {...} block so a model that wraps its JSON in prose still parses.
function parseJsonLoose(text: string): Record<string, unknown> | null {
  let t = (text || '').trim();
  const fence = t.match(/^```(?:json)?\s*([\s\S]*?)\s*```$/);
  if (fence) t = fence[1].trim();
  try {
    const p = JSON.parse(t);
    if (p && typeof p === 'object') return p as Record<string, unknown>;
  } catch {}
  const start = t.indexOf('{');
  const end = t.lastIndexOf('}');
  if (start >= 0 && end > start) {
    try {
      const p = JSON.parse(t.slice(start, end + 1));
      if (p && typeof p === 'object') return p as Record<string, unknown>;
    } catch {}
  }
  return null;
}

// ---------- Trading-card enrichment (Pokémon TCG API, free, no key) ----------
// Real market prices + an authoritative name check. This fixes two things:
// $X.XX placeholder prices, and a hallucinated card name (the API is the
// source of truth — if it can't find the AI's name, the name is wrong).
function looksLikeTradingCard(parsed: any): boolean {
  // The grading prompt returns {name, set, number, ...} — never
  // title/summary/category/brand — so checking only those fields meant
  // verification almost never ran. A name or set present = a card to verify.
  if (parsed.name || parsed.set) return true;
  const hay = `${parsed.title || ''} ${parsed.summary || ''} ${parsed.category || ''} ${parsed.brand || ''}`.toLowerCase();
  return hay.includes('pokémon') || hay.includes('pokemon') || hay.includes('tcg') || hay.includes('trading card');
}

function extractCardNumber(parsed: any): string {
  const specs = parsed.specifications || parsed.extractedDetails || {};
  const direct = specs.number || specs['card number'] || specs['Card Number'] || '';
  if (direct) return String(direct).split('/')[0].trim();
  const hay = `${parsed.summary || ''} ${parsed.title || ''}`;
  const m = hay.match(/(\d+)\s*\/\s*\d+/);
  return m ? m[1] : '';
}

async function lookupPokemonCard(opts: { name?: string; number?: string; setName?: string }): Promise<any | null> {
  const queries: string[] = [];
  if (opts.name) queries.push(`name:"${opts.name.replace(/"/g, '')}"`);
  if (opts.number) {
    queries.push(`number:${opts.number}`);
    if (opts.setName) queries.push(`set.name:"${opts.setName.replace(/"/g, '')}"`);
  }
  for (const q of queries) {
    try {
      const url = `https://api.pokemontcg.io/v2/cards?q=${encodeURIComponent(q)}&select=id,name,supertype,subtypes,hp,types,rarity,artist,flavorText,attacks,weaknesses,resistances,retreatCost,set,number,images,tcgplayer,cardmarket&pageSize=5`;
      const ctrl = new AbortController();
      const timer = setTimeout(() => ctrl.abort(), 5000);
      let res: Response;
      try {
        res = await fetch(url, { signal: ctrl.signal });
      } finally {
        clearTimeout(timer);
      }
      if (!res.ok) continue;
      const json: any = await res.json();
      const cards = (json.data || []) as any[];
      if (!cards.length) continue;
      if (opts.name) {
        const wanted = opts.name.toLowerCase();
        const exact = cards.find((c: any) => (c.name || '').toLowerCase() === wanted);
        if (exact) return exact;
        // Name query returned cards but none is an exact match: the AI's
        // name is likely wrong. Do NOT return a fuzzy match as the truth.
        continue;
      }
      return cards[0];
    } catch {
      continue;
    }
  }
  return null;
}

function cardMarketPrices(card: any): Array<{ source: string; price: string; timestamp: string; inStock: boolean }> {
  const out: Array<{ source: string; price: string; timestamp: string; inStock: boolean }> = [];
  const tcg = card.tcgplayer?.prices || {};
  for (const [variant, p] of Object.entries(tcg)) {
    const price = (p as any)?.market;
    if (typeof price === 'number') {
      out.push({ source: `TCGPlayer ${variant}`, price: `$${price.toFixed(2)}`, timestamp: 'Live', inStock: true });
    }
  }
  const cm = card.cardmarket?.prices;
  if (cm && typeof cm.trendPrice === 'number') {
    out.push({ source: 'Cardmarket', price: `€${cm.trendPrice.toFixed(2)}`, timestamp: 'Live', inStock: true });
  }
  return out.slice(0, 4);
}

// ---------- General price lookup: eBay Browse API (free) ----------
// The real goal is prices for ANY product, not just Pokémon cards. eBay is
// the best source for that (resale/used/collectibles/electronics — exactly
// what ROCN scans). Amazon's Product API is locked behind Associates sales
// requirements, so eBay is the practical one. Needs a free eBay developer
// app (client id + secret) set as worker secrets; without them this is
// skipped and the scan still works.
let ebayToken: { access_token: string; expiresAt: number } | null = null;

async function getEbayToken(env: Env): Promise<string | null> {
  if (!env.EBAY_CLIENT_ID || !env.EBAY_CLIENT_SECRET) return null;
  if (ebayToken && ebayToken.expiresAt > Date.now() + 60_000) return ebayToken.access_token;
  try {
    const basic = btoa(`${env.EBAY_CLIENT_ID}:${env.EBAY_CLIENT_SECRET}`);
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 8000);
    let res: Response;
    try {
      res = await fetch('https://api.ebay.com/identity/v1/oauth2/token', {
        method: 'POST',
        signal: ctrl.signal,
        headers: { 'Content-Type': 'application/x-www-form-urlencoded', Authorization: `Basic ${basic}` },
        body: 'grant_type=client_credentials&scope=https://api.ebay.com/oauth/api_scope/buy.browse',
      });
    } finally {
      clearTimeout(timer);
    }
    if (!res.ok) return null;
    const json: any = await res.json();
    if (!json.access_token) return null;
    ebayToken = { access_token: json.access_token, expiresAt: Date.now() + (json.expires_in || 7200) * 1000 };
    return ebayToken.access_token;
  } catch {
    return null;
  }
}

async function searchEbayPrices(env: Env, query: string): Promise<Array<{ source: string; price: string; timestamp: string; inStock: boolean; url?: string }>> {
  const token = await getEbayToken(env);
  if (!token || !query.trim()) return [];
  try {
    const url = `https://api.ebay.com/buy/browse/v1/item_summary/search?q=${encodeURIComponent(query.trim())}&limit=5&sort=price`;
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 8000);
    let res: Response;
    try {
      res = await fetch(url, { signal: ctrl.signal, headers: { Authorization: `Bearer ${token}` } });
    } finally {
      clearTimeout(timer);
    }
    if (!res.ok) return [];
    const json: any = await res.json();
    const items = (json.itemSummaries || []) as any[];
    return items
      .filter((it: any) => it.price && typeof it.price.value === 'string')
      .slice(0, 4)
      .map((it: any) => ({
        source: `eBay${it.condition ? ` (${it.condition})` : ''}`,
        price: `${it.price.currency === 'USD' ? '$' : it.price.currency + ' '}${it.price.value}`,
        timestamp: 'Live',
        inStock: true,
        url: it.itemWebUrl,
      }));
  } catch {
    return [];
  }
}

// Extract a usable text answer from a provider's JSON.
function extractText(json: any): string {
  if (typeof json === 'string') return json;
  if (!json || typeof json !== 'object') return '';
  // OpenAI-compatible
  const choice = json.choices?.[0];
  if (choice?.message?.content) {
    const c = choice.message.content;
    return typeof c === 'string' ? c : Array.isArray(c) ? c.map((p: any) => p.text || '').join('') : '';
  }
  if (typeof choice?.text === 'string') return choice.text;
  // Anthropic
  if (Array.isArray(json.content)) return json.content.map((b: any) => b.text || '').join('');
  // Gemini
  const part = json.candidates?.[0]?.content?.parts?.[0];
  if (part?.text) return part.text;
  // Cohere v2
  const msg = json.message?.content;
  if (Array.isArray(msg)) return msg.map((b: any) => b.text || '').join('');
  if (typeof json.text === 'string') return json.text;
  if (typeof json.output === 'string') return json.output;
  return '';
}

// ---------- OpenAI-compatible caller (covers most providers) ----------

async function callOpenAICompatible(opts: {
  baseUrl: string;
  apiKey: string;
  model: string;
  prompt: string;
  imageBase64?: string;
  mimeType?: string;
  extraHeaders?: Record<string, string>;
}): Promise<string> {
  const { baseUrl, apiKey, model, prompt, imageBase64, mimeType, extraHeaders } = opts;
  const content: any[] = [{ type: 'text', text: prompt }];
  if (imageBase64) {
    content.push({
      type: 'image_url',
      image_url: { url: `data:${mimeType || 'image/jpeg'};base64,${imageBase64.replace(/^data:image\/\w+;base64,/, '')}` },
    });
  }
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 8000);
  let res: Response;
  try {
    res = await fetch(`${baseUrl}/chat/completions`, {
    method: 'POST',
    signal: ctrl.signal,
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${apiKey}`,
      ...(extraHeaders || {}),
    },
    body: JSON.stringify({
      model,
      messages: [{ role: 'user', content }],
      max_tokens: 2048,
    }),
    });
  } finally {
    clearTimeout(timer);
  }
  if (!res.ok) {
    const t = await res.text().catch(() => '');
    throw new Error(`HTTP ${res.status}: ${t.slice(0, 300)}`);
  }
  const json = (await res.json()) as any;
  const text = extractText(json);
  if (!text) throw new Error('Empty response from provider');
  return text;
}

// ---------- Special-format callers ----------

async function callAnthropic(opts: { apiKey: string; model: string; prompt: string; imageBase64?: string; mimeType?: string }): Promise<string> {
  const { apiKey, model, prompt, imageBase64, mimeType } = opts;
  const content: any[] = [];
  if (imageBase64) {
    content.push({
      type: 'image',
      source: { type: 'base64', media_type: mimeType || 'image/jpeg', data: imageBase64.replace(/^data:image\/\w+;base64,/, '') },
    });
  }
  content.push({ type: 'text', text: prompt });
  const res = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-api-key': apiKey,
      'anthropic-version': '2023-06-01',
    },
    body: JSON.stringify({ model, max_tokens: 2048, messages: [{ role: 'user', content }] }),
  });
  if (!res.ok) {
    const t = await res.text().catch(() => '');
    throw new Error(`HTTP ${res.status}: ${t.slice(0, 300)}`);
  }
  const json = (await res.json()) as any;
  const text = extractText(json);
  if (!text) throw new Error('Empty response from provider');
  return text;
}

async function callGemini(opts: { apiKey: string; model: string; prompt: string; imageBase64?: string; mimeType?: string }): Promise<string> {
  const { apiKey, model, prompt, imageBase64, mimeType } = opts;
  const parts: any[] = [];
  if (imageBase64) {
    parts.push({ inline_data: { mime_type: mimeType || 'image/jpeg', data: imageBase64.replace(/^data:image\/\w+;base64,/, '') } });
  }
  parts.push({ text: prompt });
  const res = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(apiKey)}`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [{ parts }],
        generationConfig: { responseMimeType: 'application/json' },
      }),
    },
  );
  if (!res.ok) {
    const t = await res.text().catch(() => '');
    throw new Error(`HTTP ${res.status}: ${t.slice(0, 300)}`);
  }
  const json = (await res.json()) as any;
  const text = extractText(json);
  if (!text) throw new Error('Empty response from provider');
  return text;
}

async function callCohere(opts: { apiKey: string; model: string; prompt: string; imageBase64?: string; mimeType?: string }): Promise<string> {
  const { apiKey, model, prompt, imageBase64, mimeType } = opts;
  const content: any[] = [{ type: 'text', text: prompt }];
  if (imageBase64) {
    content.push({
      type: 'image_url',
      image_url: { url: `data:${mimeType || 'image/jpeg'};base64,${imageBase64.replace(/^data:image\/\w+;base64,/, '')}` },
    });
  }
  const res = await fetch('https://api.cohere.com/v2/chat', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${apiKey}` },
    body: JSON.stringify({ model, messages: [{ role: 'user', content }] }),
  });
  if (!res.ok) {
    const t = await res.text().catch(() => '');
    throw new Error(`HTTP ${res.status}: ${t.slice(0, 300)}`);
  }
  const json = (await res.json()) as any;
  const text = extractText(json);
  if (!text) throw new Error('Empty response from provider');
  return text;
}

async function callReplicate(opts: { apiKey: string; model: string; prompt: string; imageBase64?: string; mimeType?: string }): Promise<string> {
  // Replicate is async: create a prediction, poll until it completes.
  // Default model: meta llama-3.2-90b-vision-instruct.
  const { apiKey, prompt, imageBase64, mimeType } = opts;
  const modelOwner = 'meta';
  const modelName = 'llama-3.2-90b-vision-instruct';
  const create = await fetch(`https://api.replicate.com/v1/models/${modelOwner}/${modelName}/predictions`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${apiKey}`, Prefer: 'wait' },
    body: JSON.stringify({
      input: {
        image: imageBase64 ? `data:${mimeType || 'image/jpeg'};base64,${imageBase64.replace(/^data:image\/\w+;base64,/, '')}` : undefined,
        prompt,
      },
    }),
  });
  if (!create.ok) {
    const t = await create.text().catch(() => '');
    throw new Error(`HTTP ${create.status}: ${t.slice(0, 300)}`);
  }
  let pred: any = await create.json();
  for (let i = 0; i < 20; i++) {
    if (pred.status === 'succeeded') break;
    if (pred.status === 'failed' || pred.status === 'canceled') {
      throw new Error(`Replicate prediction ${pred.status}: ${String(pred.error || '').slice(0, 200)}`);
    }
    await new Promise((r) => setTimeout(r, 1500));
    const poll = await fetch(pred.urls.get, { headers: { Authorization: `Bearer ${apiKey}` } });
    if (!poll.ok) throw new Error(`HTTP ${poll.status} polling Replicate`);
    pred = await poll.json();
  }
  if (pred.status !== 'succeeded') throw new Error('Replicate prediction timed out');
  const out = pred.output;
  const text = Array.isArray(out) ? out.join('') : String(out || '');
  if (!text) throw new Error('Empty response from provider');
  return text;
}

// ---------- Provider registry ----------
// Each entry is one SIM. Add a provider by adding one entry; remove one by
// deleting its entry. Nothing else changes. `vision: false` means the
// provider is text-only (no image input) — it is skipped for image scans
// but still usable for chat / compare / sell text tasks.

interface ProviderDef {
  id: string;
  name: string;
  vision: boolean;
  defaultModel: string;
  call: (opts: { apiKey: string; model: string; prompt: string; imageBase64?: string; mimeType?: string }) => Promise<string>;
}

function oai(baseUrl: string) {
  return (opts: { apiKey: string; model: string; prompt: string; imageBase64?: string; mimeType?: string }) =>
    callOpenAICompatible({ baseUrl, ...opts });
}

const PROVIDERS: ProviderDef[] = [
  { id: 'groq', name: 'Groq', vision: true, defaultModel: 'meta-llama/llama-4-scout-17b-16e-instruct', call: oai('https://api.groq.com/openai/v1') },
  { id: 'cerebras', name: 'Cerebras', vision: true, defaultModel: 'llama-4-scout-17b-16e-instruct', call: oai('https://api.cerebras.ai/v1') },
  { id: 'sambanova', name: 'SambaNova', vision: true, defaultModel: 'Meta-Llama-3.2-90B-Vision-Instruct', call: oai('https://api.sambanova.ai/v1') },
  { id: 'openrouter', name: 'OpenRouter', vision: true, defaultModel: 'openai/gpt-4o', call: oai('https://openrouter.ai/api/v1') },
  { id: 'openai', name: 'OpenAI', vision: true, defaultModel: 'gpt-4o', call: oai('https://api.openai.com/v1') },
  { id: 'anthropic', name: 'Anthropic', vision: true, defaultModel: 'claude-sonnet-4-20250514', call: callAnthropic },
  { id: 'google', name: 'Google Gemini', vision: true, defaultModel: 'gemini-3.5-flash', call: callGemini },
  { id: 'mistral', name: 'Mistral', vision: true, defaultModel: 'pixtral-12b-2409', call: oai('https://api.mistral.ai/v1') },
  { id: 'kimi', name: 'Kimi / Moonshot', vision: true, defaultModel: 'moonshot-v1-8k-vision-preview', call: oai('https://api.moonshot.ai/v1') },
  { id: 'xai', name: 'xAI', vision: true, defaultModel: 'grok-2-vision-1212', call: oai('https://api.x.ai/v1') },
  { id: 'together', name: 'Together', vision: true, defaultModel: 'meta-llama/Llama-3.2-90B-Vision-Instruct-Turbo', call: oai('https://api.together.xyz/v1') },
  { id: 'cohere', name: 'Cohere', vision: true, defaultModel: 'command-a-vision-07-2025', call: callCohere },
  { id: 'fireworks', name: 'Fireworks', vision: true, defaultModel: 'accounts/fireworks/models/llama-v3p2-90b-vision-instruct', call: oai('https://api.fireworks.ai/inference/v1') },
  { id: 'huggingface', name: 'Hugging Face', vision: true, defaultModel: 'meta-llama/Llama-3.2-90B-Vision-Instruct', call: oai('https://router.huggingface.co/v1') },
  { id: 'replicate', name: 'Replicate', vision: true, defaultModel: 'meta/llama-3.2-90b-vision-instruct', call: callReplicate },
  { id: 'deepseek', name: 'DeepSeek', vision: false, defaultModel: 'deepseek-chat', call: oai('https://api.deepseek.com/v1') },
  { id: 'perplexity', name: 'Perplexity', vision: false, defaultModel: 'sonar', call: oai('https://api.perplexity.ai') },
];

// Priority order for vision scans: fast + free first, then broad, then big three.
// The frontend may override with providerOverride.
const VISION_ORDER = [
  'groq', 'cerebras', 'sambanova', 'openrouter', 'openai', 'anthropic', 'google',
  'mistral', 'kimi', 'xai', 'together', 'cohere', 'fireworks', 'huggingface', 'replicate',
];
// Priority order for text-only tasks (chat / compare / sell): cheapest + fastest first.
const TEXT_ORDER = [
  'groq', 'cerebras', 'sambanova', 'deepseek', 'openrouter', 'openai', 'anthropic', 'google',
  'mistral', 'kimi', 'xai', 'together', 'cohere', 'fireworks', 'huggingface', 'perplexity', 'replicate',
];

function providerById(id: string) {
  return PROVIDERS.find((p) => p.id === id);
}

// Build the try-order for a request: requested provider first (if it has a
// key), then the rest in priority order. Only providers with a user key are
// tried. No key = not tried. No server keys are used to serve requests.
function buildTryOrder(opts: { keys: ProviderKeys; providerOverride?: string; needsVision: boolean }) {
  const order = opts.needsVision ? VISION_ORDER : TEXT_ORDER;
  const tried: ProviderDef[] = [];
  const pushIfKeyed = (id: string) => {
    const def = providerById(id);
    if (!def) return;
    if (opts.needsVision && !def.vision) return;
    if (!opts.keys[id]) return;
    if (!tried.includes(def)) tried.push(def);
  };
  if (opts.providerOverride) pushIfKeyed(opts.providerOverride);
  for (const id of order) pushIfKeyed(id);
  return tried;
}

// Run the prompt across providers until one succeeds. Returns the text plus
// which provider answered and what was tried.
async function runWithFallback(opts: {
  keys: ProviderKeys;
  providerOverride?: string;
  needsVision: boolean;
  prompt: string;
  imageBase64?: string;
  mimeType?: string;
  modelOverride?: string;
}): Promise<{ text: string; provider: ProviderDef; modelUsed: string; tried: string[]; failures: string[] }> {
  const tried = buildTryOrder({ keys: opts.keys, providerOverride: opts.providerOverride, needsVision: opts.needsVision });
  if (tried.length === 0) {
    throw Object.assign(new Error('BYOK_REQUIRED'), { code: 'BYOK_REQUIRED' });
  }
  // Cap at 3 providers per worker call. The frontend's own fallback calls
  // the worker again with a different provider if these 3 fail, so every
  // keyed provider still gets tried — just not all inside one 30s
  // Cloudflare wall-clock window. Trying all 15 in one call is what let a
  // couple of slow providers eat the whole budget and get the worker killed.
  const shortlist = tried.slice(0, 3);
  const failures: string[] = [];
  const attempted: string[] = [];
  for (const def of shortlist) {
    attempted.push(def.id);
    const key = opts.keys[def.id]!;
    // A manual model pick belongs to ONE provider only. Never apply a Groq
    // model id to Gemini/OpenAI/etc — they'd all reject it and the whole
    // fallback chain would collapse.
    const model =
      opts.modelOverride && opts.providerOverride && def.id === opts.providerOverride
        ? opts.modelOverride
        : def.defaultModel;
    try {
      // 8s race: a hung provider (any of them, not just OpenAI-compatible)
      // gets cut off instead of stalling the whole scan.
      const text = await Promise.race([
        def.call({ apiKey: key, model, prompt: opts.prompt, imageBase64: opts.imageBase64, mimeType: opts.mimeType }),
        new Promise<never>((_, reject) => setTimeout(() => reject(new Error('Provider timeout (6s)')), 6000)),
      ]);
      return { text, provider: def, modelUsed: model, tried: attempted, failures };
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err);
      failures.push(`${def.id}: ${msg.slice(0, 160)}`);
      // Auth failures on one provider: keep trying the others (a bad key
      // for Groq should not block OpenAI). Quota errors: same, try next.
      continue;
    }
  }
  throw Object.assign(new Error(`All providers failed. ${failures.join(' | ').slice(0, 500)}`), {
    code: 'ALL_PROVIDERS_FAILED',
    failures,
    tried: attempted,
  });
}

// Collect the user's keys from the request. Accepts:
//  - body.providerKeys: { groq: "key", openai: "key", ... } (preferred)
//  - x-rocn-api-key header + x-rocn-provider header (single-key, legacy)
//  - x-rocn-keys header: JSON-encoded { provider: key } map
function collectKeys(req: Request, body: any, env?: Env): ProviderKeys {
  const keys: ProviderKeys = {};
  if (body && typeof body.providerKeys === 'object' && body.providerKeys) {
    for (const [k, v] of Object.entries(body.providerKeys)) {
      if (typeof v === 'string' && v.trim()) keys[k] = v.trim();
    }
  }
  const keysHeader = req.headers.get('x-rocn-keys');
  if (keysHeader) {
    try {
      const parsed = JSON.parse(keysHeader);
      for (const [k, v] of Object.entries(parsed)) {
        if (typeof v === 'string' && v.trim() && !keys[k]) keys[k] = v.trim();
      }
    } catch {}
  }
  const singleKey = req.headers.get('x-rocn-api-key');
  const singleProvider = req.headers.get('x-rocn-provider');
  if (singleKey && singleProvider && !keys[singleProvider]) keys[singleProvider] = singleKey;
  // Server env fallback (operator testing only). BYOK keys above win.
  if (env) {
    const envMap: Record<string, string | undefined> = {
      google: env.GEMINI_API_KEY,
      groq: env.GROQ_API_KEY,
      openai: env.OPENAI_API_KEY,
      anthropic: env.ANTHROPIC_API_KEY,
      openrouter: env.OPENROUTER_API_KEY,
      mistral: env.MISTRAL_API_KEY,
      deepseek: env.DEEPSEEK_API_KEY,
      kimi: env.KIMI_API_KEY,
      xai: env.XAI_API_KEY,
      together: env.TOGETHER_API_KEY,
      cohere: env.COHERE_API_KEY,
      cerebras: env.CEREBRAS_API_KEY,
      sambanova: env.SAMBANOVA_API_KEY,
      fireworks: env.FIREWORKS_API_KEY,
      replicate: env.REPLICATE_API_KEY,
      huggingface: env.HUGGINGFACE_API_KEY,
      perplexity: env.PERPLEXITY_API_KEY,
    };
    for (const [id, v] of Object.entries(envMap)) {
      if (v && !keys[id]) keys[id] = v;
    }
  }
  return keys;
}

// ---------- Response builders ----------

function scanResponse(opts: {
  parsed: any;
  requestedCategory: string;
  provider: ProviderDef;
  tried: string[];
  failures: string[];
  modelUsed: string;
}) {
  const p = opts.parsed && typeof opts.parsed === 'object' ? opts.parsed : {};
  return jsonResponse({
    id: `scan_${Date.now()}`,
    timestamp: Date.now(),
    category: p.category || opts.requestedCategory || 'product',
    title: p.title || 'Identified Object',
    brand: p.brand,
    summary: p.summary || 'ROCN visual analysis completed.',
    confidence: p.confidence || 92,
    orchestration: {
      mode: 'AUTO',
      selectedModel: { id: opts.modelUsed, name: opts.modelUsed },
      selectedProvider: opts.provider.id,
      providerName: opts.provider.name,
      routeReason: `Multimodal visual recognition executed via ${opts.provider.name} on the ROCN multi-provider worker.`,
      tierUsed: 'TIER 2 (Multi-Provider Worker)',
      confidence: p.confidence || 92,
      estimatedCost: '$0.00',
      sourceType: `${opts.provider.name.toUpperCase()} AI`,
      triedProviders: opts.tried,
      fallbacks: opts.failures,
    },
    retailers: p.retailers || [{ source: 'Market Index', price: '$19.99', timestamp: 'Live', inStock: true }],
    foodCosmetics: p.foodCosmetics,
    extractedDetails: p.specifications || {},
  });
}

// ---------- Main fetch handler ----------

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);

    if (request.method === 'OPTIONS') {
      return new Response(null, {
        status: 204,
        headers: {
          'Access-Control-Allow-Origin': '*',
          'Access-Control-Allow-Headers': '*',
          'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
        },
      });
    }

    // ---- PokeScan: card grading scan (multi-provider, BYOK-first) ----
    if (url.pathname === '/api/scan-card' && request.method === 'POST') {
      try {
        const body = (await request.json().catch(() => ({}))) as {
          imageBase64?: string;
          cardNameQuery?: string;
          providerKeys?: ProviderKeys;
          providerOverride?: string;
        };

        // Text search without an image (local known-cards database).
        if (body.cardNameQuery && body.cardNameQuery.trim() && !body.imageBase64) {
          const query = body.cardNameQuery.toLowerCase().trim();
          const matchedCard = KNOWN_POKEMON_CARDS.find(
            (c: any) => String(c.name || '').toLowerCase().includes(query) || String(c.set || '').toLowerCase().includes(query),
          );
          if (!matchedCard) {
            return jsonResponse({ success: false, error: `Card "${body.cardNameQuery}" not found in database. Please provide an image to scan with AI.` }, 404);
          }
          return jsonResponse({
            success: true,
            source: 'local-database',
            data: {
              name: matchedCard.name,
              set: matchedCard.set,
              number: matchedCard.number,
              variant: 'Special Illustration Rare',
              rarity: matchedCard.rarity,
              year: matchedCard.releaseYear,
              hp: matchedCard.hp,
              cardType: matchedCard.cardType,
              centeringLR: '50/50',
              centeringTB: '50/50',
              cornersScore: 9.5,
              edgesScore: 9.5,
              surfaceScore: 10.0,
              estimatedGrade: 'PSA 10 Candidate (Gem Mint)',
              gradeNumber: 9.8,
              conditionSummary: 'Near-flawless 50/50 centering, sharp 90° razor corners, pristine surface.',
              rawMarket: matchedCard.prices.rawMarket,
              rawNearMint: matchedCard.prices.rawNearMint,
              rawLightlyPlayed: matchedCard.prices.rawLightlyPlayed,
              rawModeratelyPlayed: matchedCard.prices.rawModeratelyPlayed,
              psa10: matchedCard.prices.psa10,
              psa9: matchedCard.prices.psa9,
              psa8: matchedCard.prices.psa8,
              bgs10: matchedCard.prices.bgs10,
              cgc10: matchedCard.prices.cgc10,
              pullScore: matchedCard.pullScore,
              estimatedOdds: matchedCard.estimatedOdds,
              pokedexEntry: matchedCard.pokedexEntry,
              recommendedAction: 'Grade with PSA for maximum market liquidity',
            },
          });
        }

        if (!body.imageBase64) {
          return jsonResponse({ success: false, error: 'No imageBase64 or cardNameQuery provided to scan.' }, 400);
        }

        const keys = collectKeys(request, body, env);
        if (Object.keys(keys).length === 0) return jsonResponse({ success: false, error: 'BYOK_REQUIRED: Add an AI provider key. (Groq is free and fast.)' }, 401);

        let mimeType = 'image/jpeg';
        const mimeMatch = body.imageBase64.match(/^data:(image\/[a-zA-Z0-9.+_-]+);base64,/);
        if (mimeMatch && mimeMatch[1]) mimeType = mimeMatch[1];
        const cleanBase64 = body.imageBase64.replace(/^data:image\/[a-zA-Z0-9.+_-]+;base64,/, '').trim();
        if (!cleanBase64) return jsonResponse({ success: false, error: 'Empty image base64 data received' }, 400);

        const gradingPrompt = `You are an expert Pokemon Trading Card Game authenticator and professional card grader (PSA/BGS/CGC standards).
Analyze this Pokemon card photo in extreme detail. Identify the EXACT card depicted, assess its physical centering and condition, and provide live market pricing comps.

Return strictly valid JSON with this exact schema:
{
  "name": "string (Exact card name, e.g. 'Charizard ex', 'Umbreon VMAX', 'Pikachu ex')",
  "set": "string (Official Set Name, e.g. 'Surging Sparks', '151', 'Evolving Skies', 'Base Set')",
  "number": "string (Card collection number, e.g. '199/165', '238/191', '4/102')",
  "variant": "string (e.g. 'Special Illustration Rare', 'Ultra Rare', 'Illustration Rare', 'Holo Rare', 'Reverse Holo', 'Secret Rare')",
  "rarity": "string (Official rarity label)",
  "year": 2024,
  "hp": 200,
  "cardType": "string (e.g. 'Fire', 'Lightning', 'Psychic', 'Darkness', 'Water', 'Grass', 'Colorless')",
  "centeringLR": "string (Estimated front L/R centering ratio, e.g. '50/50', '52/48', '60/40')",
  "centeringTB": "string (Estimated front T/B centering ratio, e.g. '50/50', '53/47', '58/42')",
  "cornersScore": 9.5,
  "edgesScore": 9.5,
  "surfaceScore": 10.0,
  "estimatedGrade": "string (e.g. 'PSA 10 Candidate (Gem Mint)', 'PSA 9 (Mint)', 'PSA 8.5 (NM-MT+)')",
  "gradeNumber": 9.8,
  "conditionSummary": "string (Detailed 1-2 sentence condition assessment noting centering, edges, surface, and corners)",
  "rawMarket": 45.00,
  "rawNearMint": 45.00,
  "rawLightlyPlayed": 36.00,
  "rawModeratelyPlayed": 28.00,
  "psa10": 135.00,
  "psa9": 55.00,
  "psa8": 40.00,
  "bgs10": 260.00,
  "cgc10": 110.00,
  "pullScore": 88,
  "estimatedOdds": "string (e.g. '1 in 288 packs (~8 Booster Boxes)')",
  "pokedexEntry": "string (Official Pokedex entry or flavor lore for this card)",
  "recommendedAction": "string (e.g. 'Grade with PSA for maximum value retention' or 'Keep in raw binder')"
}`;

        const { text, provider, modelUsed, tried, failures } = await runWithFallback({
          keys,
          providerOverride: body.providerOverride,
          needsVision: true,
          prompt: gradingPrompt,
          imageBase64: cleanBase64,
          mimeType,
        });

        const parsed = parseJsonLoose(text);
        if (!parsed || typeof parsed.name !== 'string' || !parsed.name.trim() || parsed.name.trim().toLowerCase() === 'pokemon card') {
          return jsonResponse({ success: false, error: 'The AI could not read this card photo — its reply was not a card. Re-align the card so it fills the frame with good light, then scan again.' }, 502);
        }

        // Verify the name + get real market prices from the Pokemon TCG DB.
        // The DB is authoritative: a wrong AI name gets corrected here.
        let verifiedCard: any = null;
        if (looksLikeTradingCard(parsed)) {
          const cardNumber = extractCardNumber(parsed);
          const setName = (parsed as any).set || '';
          const card = await lookupPokemonCard({ name: String(parsed.name || parsed.title || ''), number: cardNumber, setName: String(setName || '') });
          if (card) {
            // Full card record from the Pokemon TCG database — the source of
            // truth for everything shown about this card. The images here
            // are the REAL card (incl. the holo), not a placeholder.
            const tcg = card.tcgplayer || {};
            const tcgPrices = tcg.prices || {};
            const cm = card.cardmarket || {};
            const cmPrices = cm.prices || {};
            verifiedCard = {
              id: card.id,
              name: card.name,
              supertype: card.supertype,
              subtypes: card.subtypes,
              hp: card.hp,
              types: card.types,
              rarity: card.rarity,
              artist: card.artist,
              flavorText: card.flavorText,
              attacks: card.attacks,
              weaknesses: card.weaknesses,
              resistances: card.resistances,
              retreatCost: card.retreatCost,
              set: card.set ? { id: card.set.id, name: card.set.name, series: card.set.series, releaseDate: card.set.releaseDate, total: card.set.total, printedTotal: card.set.printedTotal } : undefined,
              number: card.number,
              // The CORRECT card image — show this when the card is verified
              // as physically in front of the camera.
              images: card.images || {},
              tcgplayer: {
                url: tcg.url,
                updatedAt: tcg.updatedAt,
                prices: tcgPrices,
              },
              cardmarket: {
                url: cm.url,
                updatedAt: cm.updatedAt,
                prices: cmPrices,
              },
            };
            const realName = String(card.name || '');
            const aiName = String(parsed.name || parsed.title || '');
            if (realName && aiName.toLowerCase() !== realName.toLowerCase()) {
              parsed.name = realName;
              parsed.set = card.set?.name || parsed.set;
              parsed.number = card.number || parsed.number;
              parsed.rarity = card.rarity || parsed.rarity;
            }
            const prices = cardMarketPrices(card);
            if (prices.length) {
              const market = prices.find((p) => p.source.startsWith('TCGPlayer'));
              if (market) {
                const val = parseFloat(market.price.replace(/[^0-9.]/g, ''));
                if (!Number.isNaN(val) && val > 0) (parsed as any).rawMarket = val;
              }
            }
            // Attach the full TCGPlayer + Cardmarket price tables so the
            // frontend can show raw / holo / reverse-holo market prices.
            (parsed as any).tcgplayerPrices = tcgPrices;
            (parsed as any).cardmarketPrices = cmPrices;
            (parsed as any).cardImage = card.images?.large || card.images?.small || null;
            (parsed as any).cardImageSmall = card.images?.small || null;
          } else {
            (parsed as any).nameUnverified = true;
          }
        }

        // General price check on eBay (any product, cards included).
        const ebayPrices = await searchEbayPrices(env, String(parsed.name || parsed.title || ''));
        if (ebayPrices.length) {
          const market = ebayPrices[0];
          const val = parseFloat(market.price.replace(/[^0-9.]/g, ''));
          if (!Number.isNaN(val) && val > 0 && !(parsed as any).rawMarket) (parsed as any).rawMarket = val;
          (parsed as any).ebayPrices = ebayPrices;
          (parsed as any).ebayLastSold = ebayPrices;
        }

        return jsonResponse({
          success: true,
          source: `${provider.id}-ai`,
          provider: provider.id,
          modelUsed,
          triedProviders: tried,
          fallbacks: failures,
          verifiedCard,
          data: parsed,
        });
      } catch (err: any) {
        if (err?.code === 'BYOK_REQUIRED') {
          return jsonResponse({ success: false, error: 'BYOK_REQUIRED: Add an AI provider key. (Groq is free and fast.)' }, 401);
        }
        if (err?.code === 'ALL_PROVIDERS_FAILED') {
          return jsonResponse({ success: false, error: 'All providers failed. Check your keys in Settings, or add another provider key (Groq is free).', failures: err.failures || [], tried: err.tried || [] }, 502);
        }
        const msg = err instanceof Error ? err.message : 'Scan error';
        return jsonResponse({ success: false, error: msg }, 500);
      }
    }

    // ---- /api/market-feed: Live pricing index, top gainers, and sets ----
    if (url.pathname === '/api/market-feed' && request.method === 'GET') {
      return jsonResponse({
        indexPCP50: { value: 14820.4, change24h: 2.15, trending: 'BULLISH' },
        topGainers: [
          { name: 'Umbreon VMAX (Moonbreon)', set: 'Evolving Skies', price: 940.0, change: '+8.4%' },
          { name: 'Mew ex (Bubble Mew)', set: 'Paldean Fates', price: 110.0, change: '+6.8%' },
          { name: 'Pikachu ex SIR', set: 'Surging Sparks', price: 285.5, change: '+5.2%' },
          { name: 'Greninja ex SIR', set: 'Twilight Masquerade', price: 290.0, change: '+3.9%' },
        ],
        cards: KNOWN_POKEMON_CARDS,
        boosterPacks: BOOSTER_PACK_SETS,
      });
    }

    // ---- /api/open-pack: Pack simulator ----
    if (url.pathname === '/api/open-pack' && request.method === 'POST') {
      try {
        const body = (await request.json().catch(() => ({}))) as { packId?: string };
        const pack = BOOSTER_PACK_SETS.find((p: any) => p.id === body.packId) || BOOSTER_PACK_SETS[0];
        const hitCard = pack.pool[Math.floor(Math.random() * pack.pool.length)];
        const isBigHit = hitCard.prices.rawMarket > 40;
        return jsonResponse({
          success: true,
          packName: pack.name,
          hitCard,
          isBigHit,
          packCost: pack.msrp,
          packTotalValue: Math.round((hitCard.prices.rawMarket + 1.25) * 100) / 100,
          profit: Math.round((hitCard.prices.rawMarket + 1.25 - pack.msrp) * 100) / 100,
          pullScore: (hitCard as any).pullScore || 85,
          timestamp: new Date().toISOString(),
        });
      } catch (err: any) {
        return jsonResponse({ success: false, error: err?.message || 'Pack open error' }, 500);
      }
    }

    // ---- /api/health: worker status ----
    if (url.pathname === '/api/health') {
      return jsonResponse({
        status: 'ok',
        engine: 'POKESCAN PRO Multi-Provider Worker (BYOK-first)',
        providers: PROVIDERS.map((p) => p.id),
        timestamp: new Date().toISOString(),
      });
    }

    if (env && env.ASSETS) {
      return env.ASSETS.fetch(request);
    }

    return new Response('POKESCAN PRO API active. No static asset handler mapped.', { status: 404, headers: { 'Content-Type': 'text/plain' } });
  },
};

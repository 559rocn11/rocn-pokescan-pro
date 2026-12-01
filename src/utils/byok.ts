// PokeScan BYOK keys — stored on the user's own device (localStorage).
// The worker never burns the operator's quota: scans send the user's own
// provider keys with each request. Groq is free and fast — get one at
// https://console.groq.com/keys
const STORAGE_KEY = 'pokescan_byok_keys';

export function loadByokKeys(): Record<string, string> {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') return {};
    const out: Record<string, string> = {};
    for (const [k, v] of Object.entries(parsed)) {
      if (typeof v === 'string' && v.trim()) out[k] = v.trim();
    }
    return out;
  } catch {
    return {};
  }
}

export function saveByokKeys(keys: Record<string, string>): void {
  try {
    const clean: Record<string, string> = {};
    for (const [k, v] of Object.entries(keys)) {
      if (typeof v === 'string' && v.trim()) clean[k] = v.trim();
    }
    localStorage.setItem(STORAGE_KEY, JSON.stringify(clean));
  } catch {
    // storage unavailable — keys just won't persist
  }
}

export function hasAnyByokKey(keys: Record<string, string>): boolean {
  return Object.keys(keys).length > 0;
}

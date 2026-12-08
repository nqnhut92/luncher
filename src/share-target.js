// Pure Grab URL validator and share target extractor.
// Usable in both browser (src/) and server (server/) without Node-only APIs.

export const isGrabHost = host =>
  typeof host === 'string' && (host === 'grab.com' || host.endsWith('.grab.com') || host === 'grab.onelink.me');

// Returns the canonical link, null to clear it, or false when the input is invalid.
export function normalizeGrabUrl(value) {
  if (typeof value !== 'string') return false;
  const text = value.trim();
  if (!text) return null;
  if (text.length > 500) return false;
  try {
    const url = new URL(text);
    if (url.protocol !== 'https:' || url.username || url.password || !isGrabHost(url.hostname)) return false;
    return url.href.length <= 500 ? url.href : false;
  } catch {
    return false;
  }
}

const TRAILING_PUNCTUATION = /[.,!?:;)}\]>"'’”…]+$/u;

// Searches url, then text, then title for https:// tokens.
// Returns the first valid Grab order URL, or null if none found.
export function extractGrabUrl(shareData) {
  if (!shareData || typeof shareData !== 'object') return null;
  const fields = [shareData.url, shareData.text, shareData.title];
  for (const field of fields) {
    if (typeof field !== 'string') continue;
    const matches = field.match(/https:\/\/\S+/g);
    if (!matches) continue;
    for (const raw of matches) {
      let token = raw;
      while (TRAILING_PUNCTUATION.test(token)) {
        token = token.replace(TRAILING_PUNCTUATION, '');
      }
      const valid = normalizeGrabUrl(token);
      if (valid) return valid;
    }
  }
  return null;
}

// Grab's metadata names no store; only the app's share text does, e.g.
// "Join the Group Order from Cơm Gà Xối Mỡ 142 - Lê Văn Duyệt! Add your favourites…".
// The text is user-supplied and unverified, so it is cleaned and bounded like other labels.
const LABEL_CONTROLS = /[\u0000-\u001f\u007f-\u009f\u061c\u200b-\u200f\u202a-\u202e\u2060-\u2069\ufeff]/g;
export const cleanStoreName = value =>
  typeof value === 'string' ? Array.from(value.replace(LABEL_CONTROLS, ' ').replace(/\s+/g, ' ').trim()).slice(0, 120).join('').trim() : '';

// Returns the store name without its branch (after the last " - "), or null.
export function grabStoreName(text) {
  if (typeof text !== 'string') return null;
  const match = text.match(/Group Order from\s+([\s\S]+?)!\s+Add your/i)
    || text.match(/Group Order from\s+([\s\S]+)![^!]*https:\/\//i);
  if (!match) return null;
  let name = cleanStoreName(match[1]);
  const branch = name.lastIndexOf(' - ');
  if (branch > 0) name = name.slice(0, branch).trim();
  return name || null;
}

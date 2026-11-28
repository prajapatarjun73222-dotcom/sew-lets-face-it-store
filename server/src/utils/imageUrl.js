const DRIVE_ID_RE = /^[A-Za-z0-9_-]{10,}$/;
const DRIVE_HOSTS = new Set(['drive.google.com', 'www.drive.google.com', 'drive.usercontent.google.com']);
const DRIVE_PATH_RE = /^\/(?:a\/[^/]+\/)?(?:file\/(?:u\/\d+\/)?d|u\/\d+\/d|d)\/([A-Za-z0-9_-]{10,})(?:\/|$)/;
const LH3_DRIVE_PATH_RE = /^\/(?:u\/\d+\/)?d\/([A-Za-z0-9_-]{10,})(?:=[^/]*)?(?:\/|$)/;

/**
 * Extracts a Google Drive file ID from common share, open, uc, download, or thumbnail URLs.
 * Returns null for non-Drive URLs and non-file Drive URLs (such as folders).
 */
export function extractGoogleDriveFileId(value) {
  if (typeof value !== 'string') return null;
  const trimmed = value.trim();
  if (!trimmed) return null;

  let parsed;
  try {
    parsed = new URL(trimmed);
  } catch {
    return null;
  }

  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') return null;

  const host = parsed.hostname.toLowerCase();

  if (host === 'lh3.googleusercontent.com') {
    const match = parsed.pathname.match(LH3_DRIVE_PATH_RE);
    return match ? match[1] : null;
  }

  if (!DRIVE_HOSTS.has(host)) return null;
  if (parsed.pathname.includes('/folders')) return null;

  const pathMatch = parsed.pathname.match(DRIVE_PATH_RE);
  if (pathMatch) return pathMatch[1];

  const idParam = parsed.searchParams.get('id')?.trim();
  if (idParam && DRIVE_ID_RE.test(idParam)) return idParam;

  return null;
}

/**
 * Normalizes any supported Google Drive file URL to the canonical thumbnail format:
 * https://drive.google.com/thumbnail?id=<FILE_ID>&sz=w1000
 * Other URLs are trimmed and returned unchanged.
 */
export function normalizeImageUrl(value) {
  if (typeof value !== 'string') return value;
  const trimmed = value.trim();
  if (!trimmed) return '';

  const fileId = extractGoogleDriveFileId(trimmed);
  return fileId ? `https://drive.google.com/thumbnail?id=${fileId}&sz=w1000` : trimmed;
}

export function normalizeImageList(values) {
  if (!Array.isArray(values)) return values;
  return values.map((value) => normalizeImageUrl(value));
}

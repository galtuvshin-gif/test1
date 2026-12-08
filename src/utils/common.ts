export function clampText(value: string, maxLen: number): string {
  return value.trim().slice(0, maxLen);
}

export function createSafeId(prefix: string, uid: string): string {
  const safeUid = uid.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 20) || 'user';
  const rand = Math.random().toString(36).slice(2, 8);
  return `${prefix}_${safeUid}_${Date.now()}_${rand}`.slice(0, 128);
}

export function getTimestampMillis(
  ts?: { toMillis?: () => number } | null,
  fallbackMs = 0
): number {
  if (ts && typeof ts.toMillis === 'function') {
    return ts.toMillis();
  }
  return fallbackMs;
}

export function parseImageDataUrl(
  dataUrl?: string
): { mimeType: string; base64: string } | undefined {
  if (!dataUrl) return undefined;
  const match = dataUrl.match(/^data:(image\/[a-zA-Z0-9+.-]+);base64,(.+)$/);
  if (!match) return undefined;
  return {
    mimeType: match[1],
    base64: match[2],
  };
}

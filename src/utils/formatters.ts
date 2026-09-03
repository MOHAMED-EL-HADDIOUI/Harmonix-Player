/**
 * Formatting and helper utilities
 */

export function formatTime(seconds: number): string {
  if (isNaN(seconds) || seconds < 0) {
    seconds = 0;
  }
  const isNegative = seconds < 0;
  const absSeconds = Math.floor(Math.abs(seconds));
  const hrs = Math.floor(absSeconds / 3600);
  const mins = Math.floor((absSeconds % 3600) / 60);
  const secs = absSeconds % 60;

  const paddedMins = mins.toString().padStart(hrs > 0 ? 2 : 1, '0');
  const paddedSecs = secs.toString().padStart(2, '0');

  if (hrs > 0) {
    return `${isNegative ? '-' : ''}${hrs}:${paddedMins}:${paddedSecs}`;
  }
  return `${isNegative ? '-' : ''}${paddedMins}:${paddedSecs}`;
}

export function formatFileSize(bytes?: number): string {
  if (!bytes || bytes <= 0) return 'Unknown size';
  const units = ['B', 'KB', 'MB', 'GB'];
  let size = bytes;
  let unitIndex = 0;
  while (size >= 1024 && unitIndex < units.length - 1) {
    size /= 1024;
    unitIndex++;
  }
  return `${size.toFixed(1)} ${units[unitIndex]}`;
}

export function formatDate(timestamp?: number): string {
  if (!timestamp) return 'Never';
  const date = new Date(timestamp);
  return date.toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

/**
 * Deterministically generates a vibrant gradient style for tracks/albums without custom artwork
 */
export function getGradientPlaceholder(seed: string): { background: string; accentColor: string } {
  const gradients = [
    { background: 'linear-gradient(135deg, #241c16 0%, #3d2c1e 100%)', accentColor: '#c89b58' },
    { background: 'linear-gradient(135deg, #171b1e 0%, #25333a 100%)', accentColor: '#7ba0ab' },
    { background: 'linear-gradient(135deg, #24171d 0%, #3c1e2d 100%)', accentColor: '#bc758c' },
    { background: 'linear-gradient(135deg, #171c18 0%, #243527 100%)', accentColor: '#7ea485' },
    { background: 'linear-gradient(135deg, #1e1826 0%, #30243f 100%)', accentColor: '#9e8ec5' },
    { background: 'linear-gradient(135deg, #291e14 0%, #47311d 100%)', accentColor: '#d69f58' },
    { background: 'linear-gradient(135deg, #1d1c1a 0%, #2f2c27 100%)', accentColor: '#c2b6a3' },
    { background: 'linear-gradient(135deg, #221612 0%, #3d241d 100%)', accentColor: '#c27a60' },
  ];

  let hash = 0;
  for (let i = 0; i < seed.length; i++) {
    hash = (hash << 5) - hash + seed.charCodeAt(i);
    hash |= 0;
  }
  const index = Math.abs(hash) % gradients.length;
  return gradients[index];
}

import { useEffect } from 'react';
import { useLibraryStore } from '../store/libraryStore';

/**
 * Mirrors the persisted `settings.theme` value onto the root element's
 * `data-theme` attribute so the token layer in `index.css` can swap palettes.
 * Values: 'dark' (default) | 'light' | 'amoled'.
 */
export function useThemeSync(): void {
  const theme = useLibraryStore((s) => s.settings.theme);

  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark' || !theme) {
      root.removeAttribute('data-theme');
    } else {
      root.setAttribute('data-theme', theme);
    }
  }, [theme]);
}

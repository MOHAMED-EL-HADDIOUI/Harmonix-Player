import React from 'react';
import { Disc, Music, User, ListMusic, Folder } from 'lucide-react';
import { getGradientPlaceholder } from '../utils/formatters';

type ArtworkKind = 'track' | 'album' | 'artist' | 'playlist' | 'folder';

interface TrackArtworkProps {
  uri?: string;
  seed: string;             // e.g. album+artist or playlist name
  alt: string;
  kind?: ArtworkKind;
  className?: string;       // sizing/border etc.
  style?: React.CSSProperties;
  /** When true and no uri, hides the gradient background and renders a subtle skeleton. */
  skeleton?: boolean;
  /** When true, the hover-play overlay is always visible (for currently-playing rows). */
  showOverlay?: boolean;
}

/**
 * Centralized artwork tile. Renders the user's image when present, otherwise
 * a deterministic gradient placeholder seeded by album+artist (so the same
 * album always shows the same color). Icons are picked by `kind` so all
 * tracks/albums/etc feel like one system.
 */
export const TrackArtwork: React.FC<TrackArtworkProps> = ({
  uri,
  seed,
  alt,
  kind = 'track',
  className = 'h-10 w-10 rounded-lg',
  style,
  skeleton = false,
  showOverlay = false,
}) => {
  const gradient = getGradientPlaceholder(seed);
  const Icon =
    kind === 'artist' ? User :
    kind === 'album' ? Disc :
    kind === 'playlist' ? ListMusic :
    kind === 'folder' ? Folder :
    Music;

  return (
    <div
      className={`relative overflow-hidden flex items-center justify-center flex-shrink-0 ${className}`}
      style={{
        background: !uri && !skeleton ? gradient.background : undefined,
        ...style,
      }}
    >
      {uri ? (
        <img
          src={uri}
          alt={alt}
          referrerPolicy="no-referrer"
          className="h-full w-full object-cover"
        />
      ) : skeleton ? (
        <div className="h-full w-full animate-pulse bg-[var(--hx-bg-3)]" />
      ) : (
        <Icon className="w-1/2 h-1/2 text-[var(--hx-text-1)] opacity-90" />
      )}
    </div>
  );
};

import React from 'react';
import { Play } from 'lucide-react';
import { Artist } from '../types';
import { usePlayerStore } from '../store/playerStore';
import { TrackArtwork } from './TrackArtwork';

interface ArtistCardProps {
  artist: Artist;
  onClick: () => void;
}

export const ArtistCard: React.FC<ArtistCardProps> = ({ artist, onClick }) => {
  const playTrack = usePlayerStore((s) => s.playTrack);

  const handlePlayArtist = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (artist.tracks.length > 0) {
      playTrack(artist.tracks[0], artist.tracks, 0);
    }
  };

  return (
    <div
      onClick={onClick}
      className="group relative flex flex-col items-center cursor-pointer rounded-2xl p-3 text-center transition-all duration-200"
    >
      <div
        className="relative aspect-square w-full max-w-[140px] overflow-hidden rounded-full"
        style={{
          boxShadow: '0 6px 20px -8px rgba(0,0,0,0.5)',
          border: '2px solid var(--hx-border-1)',
        }}
      >
        <TrackArtwork
          uri={artist.artworkUri}
          seed={artist.name}
          alt={artist.name}
          kind="artist"
          className="h-full w-full"
        />

        <button
          type="button"
          onClick={handlePlayArtist}
          className="absolute bottom-2 right-2 flex h-9 w-9 items-center justify-center rounded-full opacity-0 translate-y-1 group-hover:opacity-100 group-hover:translate-y-0 transition-all duration-200 hover:scale-110 active:scale-95"
          style={{
            background: 'var(--hx-amber)',
            color: '#0A0908',
            boxShadow: '0 8px 24px -6px rgba(200,155,88,0.55)',
          }}
          aria-label={`Play artist ${artist.name}`}
        >
          <Play className="w-3.5 h-3.5 ml-0.5" style={{ fill: '#0A0908' }} />
        </button>
      </div>

      <div className="mt-3 w-full min-w-0">
        <h4
          className="truncate text-sm font-semibold transition-colors"
          style={{ color: 'var(--hx-text-1)' }}
        >
          {artist.name}
        </h4>
        <p
          className="text-xs"
          style={{ color: 'var(--hx-text-3)' }}
        >
          {artist.trackCount} {artist.trackCount === 1 ? 'song' : 'songs'} • {artist.albumCount} {artist.albumCount === 1 ? 'album' : 'albums'}
        </p>
      </div>
    </div>
  );
};

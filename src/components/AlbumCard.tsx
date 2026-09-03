import React from 'react';
import { Play } from 'lucide-react';
import { Album } from '../types';
import { usePlayerStore } from '../store/playerStore';
import { TrackArtwork } from './TrackArtwork';

interface AlbumCardProps {
  album: Album;
  onClick: () => void;
}

export const AlbumCard: React.FC<AlbumCardProps> = ({ album, onClick }) => {
  const playTrack = usePlayerStore((s) => s.playTrack);

  const handlePlayAlbum = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (album.tracks.length > 0) {
      playTrack(album.tracks[0], album.tracks, 0);
    }
  };

  return (
    <div
      onClick={onClick}
      className="group relative flex flex-col cursor-pointer rounded-2xl p-2.5 transition-all duration-200"
    >
      <div
        className="relative aspect-square w-full overflow-hidden rounded-xl"
        style={{
          boxShadow: '0 6px 20px -8px rgba(0,0,0,0.5)',
          border: '1px solid var(--hx-border-1)',
        }}
      >
        <TrackArtwork
          uri={album.artworkUri}
          seed={album.name + album.artist}
          alt={album.name}
          kind="album"
          className="h-full w-full"
        />

        {/* Hover play button */}
        <button
          type="button"
          onClick={handlePlayAlbum}
          className="absolute bottom-2.5 right-2.5 flex h-10 w-10 items-center justify-center rounded-full opacity-0 translate-y-2 group-hover:opacity-100 group-hover:translate-y-0 transition-all duration-200 hover:scale-110 active:scale-95"
          style={{
            background: 'var(--hx-amber)',
            color: '#0A0908',
            boxShadow: '0 8px 24px -6px rgba(200,155,88,0.55)',
          }}
          aria-label={`Play album ${album.name}`}
        >
          <Play className="w-4 h-4 ml-0.5" style={{ fill: '#0A0908' }} />
        </button>
      </div>

      <div className="mt-2.5 min-w-0">
        <h4
          className="truncate text-sm font-semibold transition-colors"
          style={{ color: 'var(--hx-text-1)' }}
        >
          {album.name}
        </h4>
        <p
          className="truncate text-xs"
          style={{ color: 'var(--hx-text-3)' }}
        >
          {album.artist}
        </p>
        <span
          className="text-[11px]"
          style={{ color: 'var(--hx-text-3)', opacity: 0.7 }}
        >
          {album.trackCount} {album.trackCount === 1 ? 'track' : 'tracks'}
        </span>
      </div>
    </div>
  );
};

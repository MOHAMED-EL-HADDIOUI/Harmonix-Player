import React, { useState } from 'react';
import { X, Trash2, GripVertical, Play, ArrowUp, ArrowDown, ListMusic } from 'lucide-react';
import { usePlayerStore } from '../store/playerStore';
import { formatTime } from '../utils/formatters';
import { TrackArtwork } from './TrackArtwork';

export const QueueModal: React.FC = () => {
  const isQueueOpen = usePlayerStore((s) => s.isQueueOpen);
  const setQueueOpen = usePlayerStore((s) => s.setQueueOpen);
  const queue = usePlayerStore((s) => s.queue);
  const queueIndex = usePlayerStore((s) => s.queueIndex);
  const currentTrack = usePlayerStore((s) => s.currentTrack);
  const playTrack = usePlayerStore((s) => s.playTrack);
  const removeFromQueue = usePlayerStore((s) => s.removeFromQueue);
  const reorderQueue = usePlayerStore((s) => s.reorderQueue);
  const clearQueue = usePlayerStore((s) => s.clearQueue);

  // Drag & drop state
  const [draggedIdx, setDraggedIdx] = useState<number | null>(null);

  if (!isQueueOpen) return null;

  const totalRemainingSeconds = queue
    .slice(queueIndex + 1)
    .reduce((sum, t) => sum + (t.duration || 0), 0);

  const handleDragStart = (e: React.DragEvent, index: number) => {
    setDraggedIdx(index);
    e.dataTransfer.effectAllowed = 'move';
  };

  const handleDragOver = (e: React.DragEvent, index: number) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
  };

  const handleDrop = (e: React.DragEvent, targetIndex: number) => {
    e.preventDefault();
    if (draggedIdx !== null && draggedIdx !== targetIndex) {
      reorderQueue(draggedIdx, targetIndex);
    }
    setDraggedIdx(null);
  };

  return (
    <div
      id="queue-modal-overlay"
      className="fixed inset-0 z-50 flex flex-col backdrop-blur-xl animate-fade-in"
      style={{ background: 'rgba(0,0,0,0.75)' }}
      onClick={() => setQueueOpen(false)}
    >
      <div
        className="mx-auto flex h-full w-full max-w-lg flex-col shadow-2xl"
        style={{
          background: 'var(--hx-bg-0)',
          borderLeft: '1px solid var(--hx-border-1)',
          borderRight: '1px solid var(--hx-border-1)',
        }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div
          className="flex items-center justify-between border-b px-5 py-4"
          style={{ borderColor: 'var(--hx-border-1)' }}
        >
          <div>
            <h3
              className="text-lg font-bold"
              style={{ color: 'var(--hx-text-1)' }}
            >
              Playback Queue
            </h3>
            <p
              className="text-xs"
              style={{ color: 'var(--hx-text-3)' }}
            >
              {queue.length} {queue.length === 1 ? 'song' : 'songs'} • {formatTime(totalRemainingSeconds)} remaining
            </p>
          </div>

          <div className="flex items-center gap-2">
            {queue.length > 1 && (
              <button
                type="button"
                onClick={clearQueue}
                className="flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-semibold transition"
                style={{
                  background: 'var(--hx-bg-1)',
                  border: '1px solid var(--hx-border-1)',
                  color: 'var(--hx-text-1)',
                }}
                title="Clear upcoming songs"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Clear</span>
              </button>
            )}

            <button
              type="button"
              id="close-queue-btn"
              onClick={() => setQueueOpen(false)}
              className="flex h-9 w-9 items-center justify-center rounded-full active:scale-95 transition"
              style={{
                background: 'var(--hx-bg-1)',
                color: 'var(--hx-text-3)',
                border: '1px solid var(--hx-border-1)',
              }}
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Queue Content */}
        <div className="flex-1 overflow-y-auto px-4 py-3 space-y-4">
          {/* Currently Playing Card */}
          {currentTrack && (
            <div>
              <span
                className="text-[11px] font-bold uppercase tracking-wider"
                style={{ color: 'var(--hx-amber)' }}
              >
                Now Playing
              </span>
              <div
                className="mt-2 flex items-center justify-between rounded-xl p-3"
                style={{
                  background: 'rgba(200,155,88,0.08)',
                  border: '1px solid rgba(200,155,88,0.35)',
                }}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="h-12 w-12 flex-shrink-0 overflow-hidden rounded-lg">
                    <TrackArtwork
                      uri={currentTrack.artworkUri}
                      seed={currentTrack.album}
                      alt={currentTrack.title}
                      kind="track"
                      className="h-12 w-12"
                    />
                  </div>

                  <div className="min-w-0 flex-1">
                    <h4
                      className="truncate text-sm font-bold"
                      style={{ color: 'var(--hx-text-1)' }}
                    >
                      {currentTrack.title}
                    </h4>
                    <p
                      className="truncate text-xs"
                      style={{ color: 'var(--hx-amber)' }}
                    >
                      {currentTrack.artist}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-1">
                  <span
                    className="flex h-2 w-2 rounded-full animate-ping"
                    style={{ background: 'var(--hx-amber)' }}
                  />
                  <span
                    className="text-xs font-mono ml-2"
                    style={{ color: 'var(--hx-text-3)' }}
                  >
                    {formatTime(currentTrack.duration)}
                  </span>
                </div>
              </div>
            </div>
          )}

          {/* Up Next List */}
          <div>
            <span
              className="text-[11px] font-bold uppercase tracking-wider"
              style={{ color: 'var(--hx-text-3)' }}
            >
              Next Up ({Math.max(0, queue.length - 1)})
            </span>

            {queue.length <= 1 ? (
              <div
                className="mt-3 flex flex-col items-center justify-center rounded-xl border border-dashed p-8 text-center"
                style={{
                  borderColor: 'var(--hx-border-1)',
                  color: 'var(--hx-text-3)',
                }}
              >
                <ListMusic className="w-10 h-10 mb-2 opacity-50" />
                <p
                  className="text-sm"
                  style={{ color: 'var(--hx-text-1)' }}
                >
                  Queue is empty
                </p>
                <p
                  className="text-xs mt-1"
                  style={{ color: 'var(--hx-text-3)' }}
                >
                  Tap &quot;Play Next&quot; or &quot;Add to Queue&quot; from any track to build your list.
                </p>
              </div>
            ) : (
              <div className="mt-2 space-y-1.5">
                {queue.map((track, idx) => {
                  if (idx === queueIndex) return null;

                  const isPast = idx < queueIndex;
                  const isDragged = draggedIdx === idx;

                  return (
                    <div
                      key={`${track.id}_${idx}`}
                      draggable
                      onDragStart={(e) => handleDragStart(e, idx)}
                      onDragOver={(e) => handleDragOver(e, idx)}
                      onDrop={(e) => handleDrop(e, idx)}
                      className="group flex items-center justify-between rounded-xl border p-2.5 transition-all"
                      style={
                        isDragged
                          ? {
                              opacity: 0.4,
                              borderColor: 'var(--hx-amber)',
                              background: 'var(--hx-bg-1)',
                            }
                          : isPast
                          ? {
                              opacity: 0.5,
                              borderColor: 'var(--hx-border-1)',
                              background: 'var(--hx-bg-0)',
                            }
                          : {
                              borderColor: 'var(--hx-border-1)',
                              background: 'var(--hx-bg-1)',
                            }
                      }
                    >
                      {/* Drag Handle & Info */}
                      <div className="flex items-center gap-3 min-w-0 flex-1">
                        <div
                          className="cursor-grab active:cursor-grabbing"
                          style={{ color: 'var(--hx-text-3)' }}
                          title="Drag to reorder"
                        >
                          <GripVertical className="w-4 h-4" />
                        </div>

                        <div
                          className="relative h-10 w-10 flex-shrink-0 overflow-hidden rounded-lg cursor-pointer"
                          onClick={() => playTrack(track, queue, idx)}
                        >
                          <TrackArtwork
                            uri={track.artworkUri}
                            seed={track.album + track.artist}
                            alt={track.title}
                            kind="track"
                            className="h-10 w-10"
                          />
                          <div
                            className="absolute inset-0 flex items-center justify-center transition-opacity opacity-0 group-hover:opacity-100"
                            style={{ background: 'rgba(0,0,0,0.55)' }}
                          >
                            <Play
                              className="w-4 h-4 ml-0.5"
                              style={{ fill: '#FAF7F4', color: '#FAF7F4' }}
                            />
                          </div>
                        </div>

                        <div
                          className="min-w-0 flex-1 cursor-pointer"
                          onClick={() => playTrack(track, queue, idx)}
                        >
                          <h4
                            className="truncate text-sm font-medium"
                            style={{ color: 'var(--hx-text-1)' }}
                          >
                            {track.title}
                          </h4>
                          <p
                            className="truncate text-xs"
                            style={{ color: 'var(--hx-text-3)' }}
                          >
                            {track.artist}
                          </p>
                        </div>
                      </div>

                      {/* Right: Quick Reorder Buttons & Delete */}
                      <div className="flex items-center gap-1 pl-2">
                        <div className="flex flex-col">
                          {idx > 0 && (
                            <button
                              type="button"
                              onClick={() => reorderQueue(idx, idx - 1)}
                              className="p-1 transition"
                              style={{ color: 'var(--hx-text-3)' }}
                              title="Move Up"
                            >
                              <ArrowUp className="w-3 h-3" />
                            </button>
                          )}
                          {idx < queue.length - 1 && (
                            <button
                              type="button"
                              onClick={() => reorderQueue(idx, idx + 1)}
                              className="p-1 transition"
                              style={{ color: 'var(--hx-text-3)' }}
                              title="Move Down"
                            >
                              <ArrowDown className="w-3 h-3" />
                            </button>
                          )}
                        </div>

                        <span
                          className="text-xs font-mono px-1"
                          style={{ color: 'var(--hx-text-3)' }}
                        >
                          {formatTime(track.duration)}
                        </span>

                        <button
                          type="button"
                          onClick={() => removeFromQueue(idx)}
                          className="p-1.5 transition active:scale-95"
                          style={{ color: 'var(--hx-text-3)' }}
                          title="Remove from queue"
                        >
                          <X className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

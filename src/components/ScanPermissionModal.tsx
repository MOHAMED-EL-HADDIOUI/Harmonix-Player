import React, { useRef, useState } from 'react';
import { FolderSearch, ShieldCheck, HardDrive, Upload, AlertCircle, CheckCircle2, X } from 'lucide-react';
import { useLibraryStore } from '../store/libraryStore';

export const ScanPermissionModal: React.FC = () => {
  const isPermissionModalOpen = useLibraryStore((s) => s.isPermissionModalOpen);
  const setPermissionModalOpen = useLibraryStore((s) => s.setPermissionModalOpen);
  const scanWithPicker = useLibraryStore((s) => s.scanWithPicker);
  const scanFiles = useLibraryStore((s) => s.scanFiles);
  const isScanning = useLibraryStore((s) => s.isScanning);
  const scanProgress = useLibraryStore((s) => s.scanProgress);
  const scanErrors = useLibraryStore((s) => s.scanErrors);

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const folderInputRef = useRef<HTMLInputElement | null>(null);
  const [isDragOver, setIsDragOver] = useState(false);
  const [permissionError, setPermissionError] = useState<string | null>(null);

  if (!isPermissionModalOpen) return null;

  const handleScanPicker = async () => {
    setPermissionError(null);
    try {
      await scanWithPicker();
      if (!isScanning) {
        setPermissionModalOpen(false);
      }
    } catch (err: unknown) {
      if ((err as Error).name !== 'AbortError') {
        setPermissionError('Storage access was declined or not permitted. Try selecting individual files or folders below.');
      }
    }
  };

  const handleFileInputChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      setPermissionError(null);
      await scanFiles(e.target.files);
      setPermissionModalOpen(false);
    }
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(true);
  };

  const handleDragLeave = () => {
    setIsDragOver(false);
  };

  const handleDrop = async (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(false);
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      setPermissionError(null);
      await scanFiles(e.dataTransfer.files);
      setPermissionModalOpen(false);
    }
  };

  return (
    <div
      id="scan-permission-modal-overlay"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 backdrop-blur-xl animate-fade-in"
      style={{ background: 'rgba(0,0,0,0.8)' }}
      onClick={() => !isScanning && setPermissionModalOpen(false)}
    >
      <div
        className="relative w-full max-w-lg overflow-hidden rounded-3xl p-6 shadow-2xl"
        style={{
          border: '1px solid var(--hx-border-2)',
          background: 'var(--hx-bg-1)',
        }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Close Button */}
        {!isScanning && (
          <button
            type="button"
            onClick={() => setPermissionModalOpen(false)}
            className="absolute top-5 right-5 flex h-9 w-9 items-center justify-center rounded-full active:scale-95 transition"
            style={{
              background: 'var(--hx-bg-2)',
              color: 'var(--hx-text-3)',
              border: '1px solid var(--hx-border-1)',
            }}
          >
            <X className="w-5 h-5" />
          </button>
        )}

        {/* Header Visual */}
        <div className="flex flex-col items-center text-center">
          <div
            className="flex h-16 w-16 items-center justify-center rounded-2xl mb-4"
            style={{
              background: 'rgba(200,155,88,0.15)',
              border: '1px solid rgba(200,155,88,0.4)',
              color: 'var(--hx-amber)',
              boxShadow: '0 8px 24px -8px rgba(200,155,88,0.4)',
            }}
          >
            <FolderSearch className="w-8 h-8" />
          </div>

          <h3
            className="text-xl font-bold tracking-tight"
            style={{ color: 'var(--hx-text-1)' }}
          >
            Scan Your Local Music Library
          </h3>
          <p
            className="mt-2 text-sm max-w-sm"
            style={{ color: 'var(--hx-text-3)' }}
          >
            Harmonix Player reads your device&apos;s audio files (MP3, FLAC, WAV, AAC, M4A, OGG, OPUS) so you can listen completely offline without internet.
          </p>
        </div>

        {/* Privacy & Permission Assurances */}
        <div
          className="mt-5 space-y-2 rounded-2xl p-4 text-xs"
          style={{
            border: '1px solid var(--hx-border-1)',
            background: 'var(--hx-bg-2)',
            color: 'var(--hx-text-3)',
          }}
        >
          <div className="flex items-start gap-2.5">
            <ShieldCheck
              className="w-4 h-4 flex-shrink-0 mt-0.5"
              style={{ color: 'var(--hx-amber)' }}
            />
            <div>
              <strong style={{ color: 'var(--hx-text-1)' }}>100% Private &amp; Offline:</strong> Files stay exclusively on your device. Zero telemetry, zero uploads, zero tracking.
            </div>
          </div>
          <div className="flex items-start gap-2.5">
            <HardDrive
              className="w-4 h-4 flex-shrink-0 mt-0.5"
              style={{ color: 'var(--hx-amber)' }}
            />
            <div>
              <strong style={{ color: 'var(--hx-text-1)' }}>Metadata Extraction:</strong> Automatically reads artist names, album art, genres, and track tags.
            </div>
          </div>
        </div>

        {/* Scanning in progress status */}
        {isScanning && scanProgress && (
          <div
            className="mt-5 rounded-2xl p-4"
            style={{
              background: 'rgba(200,155,88,0.08)',
              border: '1px solid rgba(200,155,88,0.35)',
            }}
          >
            <div
              className="flex items-center justify-between text-xs font-semibold"
              style={{ color: 'var(--hx-amber)' }}
            >
              <span>Scanning audio files...</span>
              <span>
                {scanProgress.total > 0
                  ? `${scanProgress.current} / ${scanProgress.total}`
                  : `${scanProgress.current} found`}
              </span>
            </div>
            <div
              className="mt-2 h-1.5 w-full overflow-hidden rounded-full"
              style={{ background: 'var(--hx-bg-2)' }}
            >
              <div
                className="h-full transition-all duration-200 animate-pulse"
                style={{
                  background: 'var(--hx-amber)',
                  width:
                    scanProgress.total > 0
                      ? `${(scanProgress.current / scanProgress.total) * 100}%`
                      : '60%',
                }}
              />
            </div>
            <p
              className="mt-2 truncate font-mono text-[11px]"
              style={{ color: 'var(--hx-text-3)' }}
            >
              {scanProgress.fileName}
            </p>
          </div>
        )}

        {/* Permission / Error message */}
        {permissionError && (
          <div
            className="mt-4 flex items-start gap-2.5 rounded-xl p-3 text-xs"
            style={{
              border: '1px solid rgba(245,158,11,0.4)',
              background: 'rgba(245,158,11,0.12)',
              color: '#FCD34D',
            }}
          >
            <AlertCircle
              className="w-4 h-4 flex-shrink-0 mt-0.5"
              style={{ color: '#FCD34D' }}
            />
            <div>{permissionError}</div>
          </div>
        )}

        {/* Drag & Drop Box */}
        <div
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          onDrop={handleDrop}
          className="mt-5 flex flex-col items-center justify-center rounded-2xl border-2 border-dashed p-6 text-center transition-all"
          style={
            isDragOver
              ? {
                  borderColor: 'var(--hx-amber)',
                  background: 'rgba(200,155,88,0.1)',
                }
              : {
                  borderColor: 'var(--hx-border-1)',
                  background: 'var(--hx-bg-2)',
                }
          }
        >
          <Upload
            className="w-7 h-7 mb-2"
            style={{ color: 'var(--hx-text-3)' }}
          />
          <span
            className="text-xs font-medium"
            style={{ color: 'var(--hx-text-1)' }}
          >
            Drag and drop audio files or music folders here
          </span>
          <span
            className="text-[11px] mt-1"
            style={{ color: 'var(--hx-text-3)', opacity: 0.7 }}
          >
            Supports MP3, FLAC, WAV, M4A, AAC, OGG, OPUS
          </span>
        </div>

        {/* Action Buttons */}
        <div className="mt-6 flex flex-col gap-2.5">
          {/* Main Primary Button: Directory Picker */}
          <button
            type="button"
            id="scan-my-music-button"
            disabled={isScanning}
            onClick={handleScanPicker}
            className="flex w-full items-center justify-center gap-2 rounded-xl px-5 py-3 text-sm font-semibold active:scale-[0.98] transition"
            style={{
              background: 'var(--hx-amber)',
              color: '#0A0908',
              boxShadow: '0 8px 24px -8px rgba(200,155,88,0.5)',
              opacity: isScanning ? 0.5 : 1,
            }}
          >
            <FolderSearch className="w-4 h-4" />
            <span>Scan My Music Folder</span>
          </button>

          {/* Secondary Button: Native File / Folder Picker Fallback */}
          <div className="flex gap-2">
            <button
              type="button"
              disabled={isScanning}
              onClick={() => folderInputRef.current?.click()}
              className="flex-1 items-center justify-center rounded-xl py-2.5 text-xs font-semibold active:scale-[0.98] transition"
              style={{
                border: '1px solid var(--hx-border-1)',
                background: 'var(--hx-bg-2)',
                color: 'var(--hx-text-1)',
                opacity: isScanning ? 0.5 : 1,
              }}
            >
              Select Folder
            </button>

            <button
              type="button"
              disabled={isScanning}
              onClick={() => fileInputRef.current?.click()}
              className="flex-1 items-center justify-center rounded-xl py-2.5 text-xs font-semibold active:scale-[0.98] transition"
              style={{
                border: '1px solid var(--hx-border-1)',
                background: 'var(--hx-bg-2)',
                color: 'var(--hx-text-1)',
                opacity: isScanning ? 0.5 : 1,
              }}
            >
              Select Audio Files
            </button>
          </div>

          {/* Hidden file inputs */}
          <input
            ref={folderInputRef}
            type="file"
            multiple
            {...({ webkitdirectory: '', directory: '' } as React.InputHTMLAttributes<HTMLInputElement>)}
            className="hidden"
            onChange={handleFileInputChange}
          />
          <input
            ref={fileInputRef}
            type="file"
            multiple
            accept="audio/*,.mp3,.wav,.flac,.m4a,.aac,.ogg,.opus"
            className="hidden"
            onChange={handleFileInputChange}
          />
        </div>

        {/* Android Storage Tip */}
        <div
          className="mt-4 rounded-xl p-2.5 text-[11px] flex items-center gap-2"
          style={{
            border: '1px solid var(--hx-border-1)',
            background: 'var(--hx-bg-0)',
            color: 'var(--hx-text-2)',
          }}
        >
          <span
            className="rounded px-1.5 py-0.5 font-bold text-[9px] uppercase tracking-wide"
            style={{
              background: 'rgba(200,155,88,0.18)',
              color: 'var(--hx-amber)',
              border: '1px solid rgba(200,155,88,0.4)',
            }}
          >
            Android
          </span>
          <span>Select any folder (e.g. <code>/Music</code>, <code>/Download</code>, or SD Card) via your Android file manager.</span>
        </div>

        {scanErrors.length > 0 && (
          <div
            className="mt-4 text-[11px]"
            style={{ color: 'var(--hx-text-3)' }}
          >
            Skipped {scanErrors.length} unsupported or unreadable files gracefully.
          </div>
        )}
      </div>
    </div>
  );
};

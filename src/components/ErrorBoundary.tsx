import React from 'react';
import { AlertTriangle, RefreshCw } from 'lucide-react';
import { triggerHaptic } from '../utils/haptics';

interface ErrorBoundaryProps {
  children: React.ReactNode;
  /** Optional override title for nested boundaries. */
  title?: string;
}

interface ErrorBoundaryState {
  hasError: boolean;
  error: Error | null;
}

/**
 * Top-level React error boundary.
 *
 * Catches uncaught render-time exceptions from the descendant tree and
 * shows a calm fallback instead of a blank screen. The original error is
 * logged to the console so the developer console still has the full
 * stack trace, and the boundary re-arms on Reload.
 */
export class ErrorBoundary extends React.Component<ErrorBoundaryProps, ErrorBoundaryState> {
  state: ErrorBoundaryState = { hasError: false, error: null };

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return { hasError: true, error };
  }

  componentDidCatch(error: Error, info: React.ErrorInfo): void {
    console.error('[ErrorBoundary] Caught render error:', error, info.componentStack);
  }

  private handleReload = () => {
    triggerHaptic('medium');
    window.location.reload();
  };

  private handleReset = () => {
    triggerHaptic('light');
    this.setState({ hasError: false, error: null });
  };

  render() {
    if (!this.state.hasError) return this.props.children;

    const message = this.state.error?.message || 'Something went wrong while rendering this view.';
    const title = this.props.title || 'Harmonix hit an unexpected snag';

    return (
      <div
        className="flex min-h-screen flex-col items-center justify-center px-6 py-12"
        style={{ background: 'var(--hx-bg-0)', color: 'var(--hx-text-1)' }}
        role="alert"
        aria-live="assertive"
      >
        <div
          className="flex max-w-md flex-col items-center text-center"
          style={{
            background: 'var(--hx-bg-1)',
            border: '1px solid var(--hx-border-1)',
            borderRadius: 28,
            padding: 32,
            boxShadow: '0 24px 60px -20px rgba(0,0,0,0.6)',
          }}
        >
          <div
            className="mb-5 flex h-14 w-14 items-center justify-center rounded-full"
            style={{
              background: 'rgba(200,155,88,0.10)',
              color: 'var(--hx-amber)',
            }}
          >
            <AlertTriangle className="h-6 w-6" />
          </div>

          <h1
            className="mb-2 text-2xl font-extrabold tracking-tight"
            style={{ letterSpacing: '-0.02em' }}
          >
            {title}
          </h1>
          <p className="mb-4 text-sm" style={{ color: 'var(--hx-text-2)' }}>
            {message}
          </p>
          <p className="mb-6 text-xs" style={{ color: 'var(--hx-text-3)' }}>
            Your library and settings are safe. Reloading the app will resume playback from your last position.
          </p>

          <div className="flex w-full flex-col gap-2 sm:flex-row">
            <button
              type="button"
              onClick={this.handleReload}
              className="flex flex-1 items-center justify-center gap-2 rounded-full py-2.5 text-sm font-semibold transition active:scale-95"
              style={{
                background: 'var(--hx-amber)',
                color: '#0A0908',
                boxShadow: '0 10px 24px -8px var(--hx-amber-glow)',
              }}
            >
              <RefreshCw className="h-4 w-4" />
              Reload app
            </button>
            <button
              type="button"
              onClick={this.handleReset}
              className="flex-1 rounded-full py-2.5 text-sm font-semibold transition active:scale-95"
              style={{
                background: 'var(--hx-bg-2)',
                color: 'var(--hx-text-2)',
                border: '1px solid var(--hx-border-1)',
              }}
            >
              Try again
            </button>
          </div>
        </div>
      </div>
    );
  }
}

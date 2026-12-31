import React from 'react';
import { RefreshCw, ShieldAlert } from 'lucide-react';
import { logger } from '../lib/security';

interface ErrorBoundaryState {
  hasError: boolean;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  state: ErrorBoundaryState = { hasError: false };

  static getDerivedStateFromError(): ErrorBoundaryState {
    return { hasError: true };
  }

  componentDidCatch(error: Error): void {
    logger.error('ui_error_boundary_caught', {
      message: error.message,
      name: error.name,
    });
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#FAF8F4] text-[#232723] flex items-center justify-center p-6">
          <div className="max-w-md w-full bg-white rounded-2xl border border-[#232723]/10 p-8 text-center space-y-4 shadow-[0_12px_32px_rgba(30,63,46,0.06)]">
            <div className="w-14 h-14 rounded-full bg-[#EFECE4] text-[#1E3F2E] flex items-center justify-center mx-auto">
              <ShieldAlert className="w-6 h-6" />
            </div>
            <h1 className="font-display text-3xl font-semibold text-[#232723]">
              Something went wrong
            </h1>
            <p className="text-sm text-[#5C645C] leading-relaxed">
              We hit an unexpected display error. Your saved bag and account remain safe.
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#1E3F2E] text-[#FAF8F4] text-sm font-semibold hover:bg-[#163022] transition-colors"
            >
              <RefreshCw className="w-4 h-4" />
              <span>Reload Page</span>
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

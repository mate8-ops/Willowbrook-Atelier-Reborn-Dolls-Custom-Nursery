import React, { Component, ErrorInfo, ReactNode } from 'react';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  errorMessage: string;
}

export class ErrorBoundary extends Component<Props, State> {
  public state: State = {
    hasError: false,
    errorMessage: '',
  };

  public static getDerivedStateFromError(error: Error): State {
    return {
      hasError: true,
      errorMessage: error.message || 'An unexpected error occurred.',
    };
  }

  public componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error('Uncaught error in ErrorBoundary:', error, errorInfo);
  }

  public render() {
    if (this.state.hasError) {
      let parsedError: { error?: string; operationType?: string; path?: string } | null = null;
      try {
        parsedError = JSON.parse(this.state.errorMessage);
      } catch {
        parsedError = null;
      }

      return (
        <div className="min-h-screen bg-[#FAF7F5] text-[#23141D] flex items-center justify-center p-6">
          <div className="max-w-lg w-full bg-white border border-[#E6D9D5] rounded-2xl p-8 space-y-4">
            <p className="text-xs font-medium uppercase tracking-widest text-[#9B3B4E]">
              Application Notice
            </p>
            <h1 className="font-display text-3xl font-semibold text-[#23141D]">
              Something interrupted your session
            </h1>
            <p className="text-sm text-[#6E5863] leading-relaxed">
              {parsedError?.error
                ? `We could not complete the ${parsedError.operationType || 'database'} request on ${parsedError.path || 'the catalog'}: ${parsedError.error}`
                : this.state.errorMessage}
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="px-5 py-2.5 text-sm font-medium bg-[#5E2347] text-white rounded-xl hover:bg-[#471835] transition-colors"
            >
              Reload Storefront
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}

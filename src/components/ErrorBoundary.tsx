import React from 'react';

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
    console.error('Studio ErrorBoundary:', error);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="flex min-h-screen flex-col items-center justify-center bg-[#0A0A0D] px-6 text-center text-[#F4F4F5]">
          <h1
            className="text-xl font-semibold tracking-tight"
            style={{ fontFamily: 'var(--font-display)' }}
          >
            Algo salió mal en el estudio
          </h1>
          <p className="mt-2 max-w-sm text-sm text-[#8C8C96]">
            Recarga la página para recuperar tu sesión de edición sin problemas.
          </p>
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="mt-5 rounded-md bg-[#F2B705] px-4 py-2 text-xs font-semibold text-[#0A0A0D] hover:bg-[#FFD036]"
          >
            Recargar estudio
          </button>
        </div>
      );
    }

    return this.props.children;
  }
}

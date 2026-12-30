import { Component, type ErrorInfo, type ReactNode } from 'react';

interface ErrorBoundaryProps {
  children: ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export default class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  constructor(props: ErrorBoundaryProps) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      message: error?.message || 'An unexpected display error occurred.',
    };
  }

  componentDidCatch(error: Error, info: ErrorInfo): void {
    console.error('UI error boundary caught:', error?.name, info?.componentStack?.slice(0, 200));
  }

  handleReload = (): void => {
    this.setState({ hasError: false, message: '' });
    window.scrollTo({ top: 0 });
  };

  render(): ReactNode {
    if (this.state.hasError) {
      return (
        <div className="flex min-h-screen items-center justify-center bg-canvas px-6 py-12 text-ink">
          <div className="w-full max-w-md space-y-4 rounded-xl border border-line bg-surface p-6">
            <h1 className="font-display text-lg font-semibold text-ink">
              Something went wrong displaying this view
            </h1>
            <p className="text-sm leading-relaxed text-ink-muted">
              {this.state.message}
            </p>
            <div className="flex items-center gap-3 pt-2">
              <button
                type="button"
                onClick={this.handleReload}
                className="rounded-lg bg-accent px-4 py-2 text-xs font-medium text-white hover:bg-accent-hover cursor-pointer"
              >
                Reset view
              </button>
              <button
                type="button"
                onClick={() => window.location.reload()}
                className="rounded-lg border border-line-strong px-4 py-2 text-xs font-medium text-ink hover:bg-surface-subtle cursor-pointer"
              >
                Reload page
              </button>
            </div>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}

import React from 'react';

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode; panelName?: string },
  State
> {
  constructor(props: { children: React.ReactNode; panelName?: string }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, message: error.message };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div
          role="alert"
          className="rounded-xl border border-[var(--danger)]/40 bg-[var(--surface)] p-5 text-sm text-[var(--text)]"
        >
          <p className="font-semibold text-[var(--danger)]">
            {this.props.panelName ?? 'Panel'} encountered an error
          </p>
          <p className="text-xs text-[var(--text-muted)] mt-1">{this.state.message}</p>
          <button
            type="button"
            onClick={() => this.setState({ hasError: false, message: '' })}
            className="mt-3 px-3 py-1.5 rounded-lg bg-[var(--primary)] text-white text-xs cursor-pointer"
          >
            Retry
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}

import { Component, type ErrorInfo, type ReactNode } from 'react';
import { AlertTriangle, RotateCcw } from 'lucide-react';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends Component<Props, State> {
  state: State = { hasError: false, message: '' };

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, message: error.message || 'An unexpected error occurred.' };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('EventHub PH ErrorBoundary caught:', error, info);
  }

  render() {
    if (this.state.hasError) {
      let friendlyMessage = this.state.message;
      if (friendlyMessage.includes('Quota exceeded')) {
        friendlyMessage =
          'Daily Firestore usage quota was reached. Quota resets tomorrow, or you can review your Firebase Spark plan limits.';
      } else if (friendlyMessage.includes('permission-denied') || friendlyMessage.includes('Missing or insufficient permissions')) {
        friendlyMessage = 'You do not have permission to perform that action. Please sign in again or check your account role.';
      }

      return (
        <div className="min-h-screen flex items-center justify-center p-6 bg-[var(--eh-bg)] text-[var(--eh-ink)]">
          <div className="max-w-md w-full bg-[var(--eh-card)] border border-[var(--eh-line)] rounded-2xl p-6 space-y-4">
            <div className="flex items-center gap-3 text-[var(--eh-brand)]">
              <AlertTriangle className="w-6 h-6 shrink-0" />
              <h2 className="text-xl font-bold font-display">Something went wrong</h2>
            </div>
            <p className="text-sm text-[var(--eh-mute)] leading-relaxed break-words">
              {friendlyMessage}
            </p>
            <button
              type="button"
              onClick={() => {
                this.setState({ hasError: false, message: '' });
                window.location.reload();
              }}
              className="w-full min-h-[44px] inline-flex items-center justify-center gap-2 rounded-xl bg-[var(--eh-brand)] hover:bg-[var(--eh-brand-hover)] text-white font-semibold text-sm px-4 py-2.5 transition-colors cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
              Reload EventHub PH
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}

import React from "react";
import { UI_PRIMARY_BUTTON, UI_SURFACE_CARD } from "../../constants/uiClasses";
import { sanitizeErrorMessage } from "../../utils/security";

/** Props accepted by `ErrorBoundary`. */
interface ErrorBoundaryProps {
  /** Descendant subtree guarded by the error boundary. */
  readonly children: React.ReactNode;
}

/** Internal error state tracked by `ErrorBoundary`. */
interface ErrorBoundaryState {
  /** Whether a descendant threw an unhandled render error. */
  readonly hasError: boolean;
}

/**
 * Top-level error boundary preventing white-screen crashes and offering recovery.
 */
export class ErrorBoundary extends React.Component<ErrorBoundaryProps, ErrorBoundaryState> {
  /**
   * Initialize boundary state without an active error.
   *
   * @param props - Component props containing child elements.
   */
  constructor(props: ErrorBoundaryProps) {
    super(props);
    this.state = { hasError: false };
  }

  /**
   * Derive error boundary state when a descendant throws during render.
   *
   * @returns Updated state flagging an active error.
   */
  static getDerivedStateFromError(): ErrorBoundaryState {
    return { hasError: true };
  }

  /**
   * Log sanitized error diagnostics in development builds.
   *
   * @param err - Caught runtime error instance.
   * @returns Nothing.
   */
  override componentDidCatch(err: Error): void {
    if (import.meta.env.DEV) {
      console.error("[BreatheSafe UI Error]", sanitizeErrorMessage(err));
    }
  }

  /**
   * Render fallback alert UI on crash or normal descendant children otherwise.
   *
   * @returns Fallback recovery view or protected child tree.
   */
  override render(): React.ReactNode {
    if (this.state.hasError) {
      return (
        <div
          role="alert"
          className="min-h-screen bg-canvas text-zinc-100 flex items-center justify-center p-6"
        >
          <div className={`max-w-md w-full p-6 ${UI_SURFACE_CARD} rounded-2xl text-center space-y-4`}>
            <h1 className="font-display text-xl font-bold text-zinc-100">Something went wrong</h1>
            <p className="text-sm text-zinc-300">
              BreatheSafe India encountered an unexpected display error. Your local preferences are safe.
            </p>
            <button
              type="button"
              onClick={() => this.setState({ hasError: false })}
              className={`px-4 py-2 text-sm ${UI_PRIMARY_BUTTON}`}
            >
              Try Again
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

import { Component, type ErrorInfo, type ReactNode } from 'react';

export class ErrorBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  componentDidCatch(_error: Error, _info: ErrorInfo) {
    // Do not log private API data or credentials to the browser console.
  }
  render() {
    if (this.state.failed)
      return (
        <main className="fatal">
          <h1>This page could not be displayed.</h1>
          <p>Reload to return to the sign-in screen.</p>
          <button className="button" onClick={() => window.location.assign('/')}>
            Reload application
          </button>
        </main>
      );
    return this.props.children;
  }
}

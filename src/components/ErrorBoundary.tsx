import React, { Component, ReactNode } from "react";

interface Props {
  fallback?: ReactNode;
  children: ReactNode;
}

export class ErrorBoundary extends Component<Props> {
  state = { hasError: false } as any;

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  componentDidCatch(error: Error, info: any) {
    console.error("ErrorBoundary caught:", error, info);
  }

  render() {
    if (this.state.hasError) {
      return this.props.fallback ?? <div>Something went wrong.</div>;
    }
    return this.props.children;
  }
}

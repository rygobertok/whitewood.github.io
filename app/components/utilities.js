import { jsx as _jsx } from "react/jsx-runtime";
/*!
 * Whitewood
 * Copyright (c) 2026 Cliff Pyles
 * Released under the MIT License: https://opensource.org/license/mit
 * Original: https://codepen.io/editor/cliffpyles/pen/01a21073-b963-7328-99ae-2b02c55b5970
 */
// Intended use: the error boundary and StatusBoundary, which pairs Suspense
// with error handling so a view's data is always defined when it renders.
import { Component, Suspense } from "react";
export class ErrorBoundary extends Component {
  state = {
    error: null
  };
  static getDerivedStateFromError(error) {
    return {
      error
    };
  }
  componentDidCatch(error, info) {
    this.props.onError(error, info);
  }
  render() {
    const {
      error
    } = this.state;
    if (error === null) return this.props.children;
    return this.props.fallback(error, () => this.setState({
      error: null
    }));
  }
}
export const StatusBoundary = ({
  loading,
  failed,
  onError,
  children
}) => _jsx(ErrorBoundary, {
  fallback: failed,
  onError: onError,
  children: _jsx(Suspense, {
    fallback: loading,
    children: children
  })
});
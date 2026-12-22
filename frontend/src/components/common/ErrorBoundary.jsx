import React from 'react';
import { Button, Result } from 'antd';

export class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }

  componentDidCatch(error, info) {
    console.error('[ErrorBoundary]', error, info);
  }

  render() {
    if (this.state.hasError) {
      if (this.props.fallback) {
        return this.props.fallback;
      }
      return (
        <div className="min-h-[320px] flex items-center justify-center p-6">
          <Result
            status="warning"
            title="Something went wrong displaying this section"
            subTitle={this.state.error?.message || 'Please refresh the page or try again.'}
            extra={
              <Button type="primary" onClick={() => this.setState({ hasError: false, error: null })}>
                Try Again
              </Button>
            }
          />
        </div>
      );
    }
    return this.props.children;
  }
}

import React from 'react';
import { AlertCircle, RefreshCw } from 'lucide-react';
import { Card, Button } from './ui';

export default class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }

  componentDidCatch(error, errorInfo) {
    console.error('Uncaught error caught by ErrorBoundary:', error, errorInfo);
  }

  handleReload = () => {
    this.setState({ hasError: false, error: null });
    window.location.reload();
  };

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-gray-50 flex items-center justify-center p-4">
          <Card className="max-w-md w-full p-8 text-center space-y-6">
            <div className="w-14 h-14 bg-red-50 text-red-600 rounded-full flex items-center justify-center mx-auto">
              <AlertCircle className="w-7 h-7" />
            </div>
            <div>
              <h2 className="text-xl font-bold text-gray-900 mb-2">Something went wrong</h2>
              <p className="text-sm text-gray-600 leading-relaxed">
                An unexpected UI error occurred. You can reload the page to restore your session.
              </p>
              {this.state.error?.message && (
                <div className="mt-3 p-3 bg-red-50 text-red-800 text-xs rounded-xl text-left font-mono overflow-x-auto">
                  {this.state.error.message}
                </div>
              )}
            </div>
            <Button
              variant="primary"
              size="md"
              icon={RefreshCw}
              className="w-full justify-center"
              onClick={this.handleReload}
            >
              Reload Page
            </Button>
          </Card>
        </div>
      );
    }

    return this.props.children;
  }
}

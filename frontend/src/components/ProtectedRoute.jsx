import React from 'react';
import { Card, Button } from './ui';
import { Lock } from 'lucide-react';

export default function ProtectedRoute({ isAuthed, setView, children, message = 'Please log in to access this page.' }) {
  if (!isAuthed) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20 flex items-center justify-center">
        <Card className="max-w-md w-full p-8 text-center space-y-6">
          <div className="w-14 h-14 bg-blue-50 text-blue-600 rounded-full flex items-center justify-center mx-auto shadow-xs">
            <Lock className="w-7 h-7" />
          </div>
          <div>
            <h2 className="text-xl font-bold text-gray-900 mb-2">Authentication Required</h2>
            <p className="text-sm text-gray-600 leading-relaxed">{message}</p>
          </div>
          <Button
            variant="primary"
            size="lg"
            className="w-full"
            onClick={() => setView?.('login')}
          >
            Log In Now
          </Button>
        </Card>
      </div>
    );
  }

  return children;
}

import React from 'react';
import { Button } from './Button';

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return { hasError: true, message: error.message };
  }

  render() {
    if (this.state.hasError) {
      return (
        <main className="flex min-h-dvh flex-col items-center justify-center bg-[#FFF8F1] p-6 text-center dark:bg-[#0B141A]">
          <div className="max-w-md rounded-2xl bg-white p-6 shadow-sm dark:bg-[#111B21]">
            <h1 className="font-display text-lg font-bold text-[#1E1B17] dark:text-[#F7F0E7]">
              Something went wrong
            </h1>
            <p className="mt-2 text-sm text-[#3C4A3D] dark:text-[#8696A0]">
              {this.state.message || 'An unexpected error occurred.'}
            </p>
            <div className="mt-4">
              <Button onClick={() => window.location.assign('/chats')}>
                Return to Chats
              </Button>
            </div>
          </div>
        </main>
      );
    }
    return this.props.children;
  }
}

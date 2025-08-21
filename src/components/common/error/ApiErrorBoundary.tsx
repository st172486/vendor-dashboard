import React from 'react';
import { AlertCircle, RefreshCw, Home } from 'lucide-react';
import { Button } from '@/components/ui/button';

interface ApiErrorBoundaryProps {
  error?: Error | unknown;
  message?: string;
  showRetry?: boolean;
  showGoHome?: boolean;
  onRetry?: () => void;
  onGoHome?: () => void;
  className?: string;
  size?: 'sm' | 'md' | 'lg';
}

export const ApiErrorBoundary: React.FC<ApiErrorBoundaryProps> = ({
  error,
  message = 'Something went wrong',
  showRetry = true,
  showGoHome = false,
  onRetry,
  onGoHome,
  className = '',
  size = 'md'
}) => {
  const sizeClasses = {
    sm: 'p-4 space-y-3',
    md: 'p-6 space-y-4',
    lg: 'p-8 space-y-6'
  };

  const iconSizes = {
    sm: 'h-8 w-8',
    md: 'h-12 w-12',
    lg: 'h-16 w-16'
  };

  const textSizes = {
    sm: { title: 'text-lg', description: 'text-sm' },
    md: { title: 'text-xl', description: 'text-base' },
    lg: { title: 'text-2xl', description: 'text-lg' }
  };

  // Extract error message if error is provided
  const errorMessage = error instanceof Error ? error.message : message;

  return (
    <div className={`
      flex flex-col items-center justify-center 
      bg-red-50 border border-red-200 rounded-lg 
      dark:bg-red-950/20 dark:border-red-800/30
      ${sizeClasses[size]} ${className}
    `}>
      {/* Error Icon */}
      <div className="flex items-center justify-center">
        <AlertCircle className={`${iconSizes[size]} text-red-500 dark:text-red-400`} />
      </div>

      {/* Error Message */}
      <div className="text-center space-y-2">
        <h3 className={`font-semibold text-red-800 dark:text-red-200 ${textSizes[size].title}`}>
          Error Loading Data
        </h3>
        <p className={`text-red-600 dark:text-red-300 ${textSizes[size].description} max-w-md`}>
          {errorMessage}
        </p>
      </div>

      {/* Action Buttons */}
      {(showRetry || showGoHome) && (
        <div className="flex flex-col sm:flex-row gap-3 pt-2">
          {showRetry && onRetry && (
            <Button
              onClick={onRetry}
              variant="outline"
              className="
                border-red-300 text-red-700 hover:bg-red-100 hover:border-red-400
                dark:border-red-700 dark:text-red-300 dark:hover:bg-red-900/20 dark:hover:border-red-600
                flex items-center gap-2 cursor-pointer
              "
            >
              <RefreshCw className="h-4 w-4" />
              Try Again
            </Button>
          )}
          {showGoHome && onGoHome && (
            <Button
              onClick={onGoHome}
              variant="outline"
              className="
                border-gray-300 text-gray-700 hover:bg-gray-100 hover:border-gray-400
                dark:border-gray-600 dark:text-gray-300 dark:hover:bg-gray-800 dark:hover:border-gray-500
                flex items-center gap-2 cursor-pointer
              "
            >
              <Home className="h-4 w-4" />
              Go Home
            </Button>
          )}
        </div>
      )}
    </div>
  );
};

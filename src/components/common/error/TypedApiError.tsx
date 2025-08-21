import React from 'react';
import { AlertTriangle, Wifi, Server, Shield, Clock } from 'lucide-react';
import { ApiErrorBoundary } from './ApiErrorBoundary';

export type ErrorType = 
  | 'network' 
  | 'server' 
  | 'unauthorized' 
  | 'timeout' 
  | 'validation' 
  | 'not-found' 
  | 'generic';

interface ErrorConfig {
  icon: React.ReactNode;
  title: string;
  message: string;
  showRetry: boolean;
}

const errorConfigs: Record<ErrorType, ErrorConfig> = {
  network: {
    icon: <Wifi className="h-12 w-12 text-red-500" />,
    title: 'Network Error',
    message: 'Please check your internet connection and try again.',
    showRetry: true
  },
  server: {
    icon: <Server className="h-12 w-12 text-red-500" />,
    title: 'Server Error',
    message: 'Our servers are experiencing issues. Please try again later.',
    showRetry: true
  },
  unauthorized: {
    icon: <Shield className="h-12 w-12 text-red-500" />,
    title: 'Unauthorized',
    message: 'You don\'t have permission to access this resource.',
    showRetry: false
  },
  timeout: {
    icon: <Clock className="h-12 w-12 text-red-500" />,
    title: 'Request Timeout',
    message: 'The request took too long to complete. Please try again.',
    showRetry: true
  },
  validation: {
    icon: <AlertTriangle className="h-12 w-12 text-red-500" />,
    title: 'Validation Error',
    message: 'Please check your input and try again.',
    showRetry: false
  },
  'not-found': {
    icon: <AlertTriangle className="h-12 w-12 text-red-500" />,
    title: 'Not Found',
    message: 'The requested resource was not found.',
    showRetry: false
  },
  generic: {
    icon: <AlertTriangle className="h-12 w-12 text-red-500" />,
    title: 'Something went wrong',
    message: 'An unexpected error occurred. Please try again.',
    showRetry: true
  }
};

interface TypedApiErrorProps {
  errorType: ErrorType;
  customMessage?: string;
  onRetry?: () => void;
  onGoHome?: () => void;
  showGoHome?: boolean;
  className?: string;
  size?: 'sm' | 'md' | 'lg';
}

export const TypedApiError: React.FC<TypedApiErrorProps> = ({
  errorType,
  customMessage,
  onRetry,
  onGoHome,
  showGoHome = false,
  className = '',
  size = 'md'
}) => {
  const config = errorConfigs[errorType];
  const message = customMessage || config.message;

  return (
    <ApiErrorBoundary
      message={message}
      showRetry={config.showRetry}
      showGoHome={showGoHome}
      onRetry={onRetry}
      onGoHome={onGoHome}
      className={className}
      size={size}
    />
  );
};

import React from 'react';
import { useNavigate } from '@tanstack/react-router';
import { TypedApiError } from './TypedApiError';
import { useErrorType } from '../../../hooks/useErrorType';

interface SmartApiErrorProps {
  error: Error | unknown;
  onRetry?: () => void;
  customMessage?: string;
  showGoHome?: boolean;
  className?: string;
  size?: 'sm' | 'md' | 'lg';
  homePath?: string;
}

export const SmartApiError: React.FC<SmartApiErrorProps> = ({
  error,
  onRetry,
  customMessage,
  showGoHome = true,
  className = '',
  size = 'md',
  homePath = '/dashboard'
}) => {
  const navigate = useNavigate();
  const errorType = useErrorType({ error });

  const handleGoHome = () => {
    navigate({ to: homePath });
  };

  return (
    <TypedApiError
      errorType={errorType}
      customMessage={customMessage}
      onRetry={onRetry}
      onGoHome={handleGoHome}
      showGoHome={showGoHome}
      className={className}
      size={size}
    />
  );
};

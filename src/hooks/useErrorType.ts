import { useMemo } from 'react';
import type { ErrorType } from '../components/common/error/TypedApiError';

interface UseErrorTypeOptions {
  error: Error | unknown;
  defaultType?: ErrorType;
}

export const useErrorType = ({ error, defaultType = 'generic' }: UseErrorTypeOptions): ErrorType => {
  return useMemo(() => {
    if (!error) return defaultType;

    if (error instanceof Error) {
      const message = error.message.toLowerCase();
      
      // Network errors
      if (message.includes('network') || 
          message.includes('fetch') || 
          message.includes('connection') ||
          message.includes('timeout') ||
          error.name === 'NetworkError') {
        return 'network';
      }
      
      // Server errors
      if (message.includes('500') || 
          message.includes('502') || 
          message.includes('503') || 
          message.includes('504') ||
          message.includes('server') ||
          message.includes('internal')) {
        return 'server';
      }
      
      // Authorization errors
      if (message.includes('401') || 
          message.includes('unauthorized') || 
          message.includes('forbidden') ||
          message.includes('403')) {
        return 'unauthorized';
      }
      
      // Timeout errors
      if (message.includes('timeout') || 
          message.includes('408') ||
          error.name === 'TimeoutError') {
        return 'timeout';
      }
      
      // Validation errors
      if (message.includes('400') || 
          message.includes('validation') || 
          message.includes('invalid') ||
          message.includes('bad request')) {
        return 'validation';
      }
      
      // Not found errors
      if (message.includes('404') || 
          message.includes('not found')) {
        return 'not-found';
      }
    }
    
    // Check if it's a Response object
    if (typeof error === 'object' && error !== null && 'status' in error) {
      const status = (error as { status: number }).status;
      
      switch (Math.floor(status / 100)) {
        case 4:
          if (status === 401 || status === 403) return 'unauthorized';
          if (status === 404) return 'not-found';
          if (status === 408) return 'timeout';
          return 'validation';
        case 5:
          return 'server';
        default:
          return defaultType;
      }
    }
    
    return defaultType;
  }, [error, defaultType]);
};

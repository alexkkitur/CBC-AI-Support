import { useState, useCallback } from 'react';
import { ErrorHandler, ApiError } from '../utils/errorHandler';

interface UseApiCallState<T> {
  data: T | null;
  loading: boolean;
  error: ApiError | null;
}

export function useApiCall<T>() {
  const [state, setState] = useState<UseApiCallState<T>>({
    data: null,
    loading: false,
    error: null
  });

  const execute = useCallback(async (
    apiCall: () => Promise<T>,
    options: { retries?: boolean; onSuccess?: (data: T) => void; onError?: (error: ApiError) => void } = {}
  ) => {
    setState(prev => ({ ...prev, loading: true, error: null }));
    
    let attempt = 0;
    
    const makeRequest = async (): Promise<void> => {
      try {
        const result = await apiCall();
        setState({ data: result, loading: false, error: null });
        options.onSuccess?.(result);
      } catch (error) {
        const apiError = ErrorHandler.parseError(error);
        
        if (options.retries && ErrorHandler.shouldRetry(apiError, attempt)) {
          attempt++;
          const delay = ErrorHandler.getRetryDelay(attempt);
          setTimeout(makeRequest, delay);
          return;
        }
        
        setState({ data: null, loading: false, error: apiError });
        options.onError?.(apiError);
      }
    };
    
    await makeRequest();
  }, []);

  const reset = useCallback(() => {
    setState({ data: null, loading: false, error: null });
  }, []);

  return { ...state, execute, reset };
}
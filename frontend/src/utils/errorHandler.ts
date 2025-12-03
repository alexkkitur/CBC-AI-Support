export interface ApiError {
  message: string;
  code?: string;
  status?: number;
  retryable?: boolean;
}

export class ErrorHandler {
  static parseError(error: any): ApiError {
    if (error.response) {
      return {
        message: error.response.data?.error || error.response.data?.message || 'Server error occurred',
        status: error.response.status,
        retryable: error.response.status >= 500 || error.response.status === 408
      };
    }
    
    if (error.request) {
      return {
        message: 'Network error - please check your connection',
        code: 'NETWORK_ERROR',
        retryable: true
      };
    }
    
    return {
      message: error.message || 'An unexpected error occurred',
      retryable: false
    };
  }

  static getRetryDelay(attempt: number): number {
    return Math.min(1000 * Math.pow(2, attempt), 10000);
  }

  static shouldRetry(error: ApiError, attempt: number): boolean {
    return error.retryable && attempt < 3;
  }
}
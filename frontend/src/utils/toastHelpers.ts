import { toast } from 'sonner';
import { ApiError } from './errorHandler';

export const showErrorToast = (error: ApiError | string, title?: string) => {
  const message = typeof error === 'string' ? error : error.message;
  const isRetryable = typeof error === 'object' && error.retryable;
  
  toast.error(title || 'Error', {
    description: message,
    action: isRetryable ? {
      label: 'Retry available',
      onClick: () => {}
    } : undefined,
    duration: isRetryable ? 6000 : 4000
  });
};

export const showSuccessToast = (message: string, title?: string) => {
  toast.success(title || 'Success', {
    description: message,
    duration: 3000
  });
};

export const showLoadingToast = (message: string, id?: string) => {
  return toast.loading(message, { id });
};

export const dismissToast = (id: string) => {
  toast.dismiss(id);
};
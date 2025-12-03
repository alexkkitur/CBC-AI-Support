import { Button } from './button';
import { RefreshCw } from 'lucide-react';
import { LoadingSpinner } from './loading-spinner';

interface RetryButtonProps {
  onRetry: () => void;
  loading?: boolean;
  disabled?: boolean;
  text?: string;
  className?: string;
}

export function RetryButton({ 
  onRetry, 
  loading = false, 
  disabled = false, 
  text = "Retry", 
  className 
}: RetryButtonProps) {
  return (
    <Button
      onClick={onRetry}
      disabled={disabled || loading}
      variant="outline"
      className={className}
    >
      {loading ? (
        <LoadingSpinner size="sm" />
      ) : (
        <RefreshCw className="w-4 h-4 mr-2" />
      )}
      {text}
    </Button>
  );
}
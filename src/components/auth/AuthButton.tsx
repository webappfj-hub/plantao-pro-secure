import { forwardRef, type ButtonHTMLAttributes, type ReactNode } from 'react';
import { Loader2 } from 'lucide-react';
import { cn } from '@/lib/utils';

interface AuthButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'master' | 'admin' | 'register' | 'secondary';
  loading?: boolean;
  loadingText?: string;
  icon?: ReactNode;
  children: ReactNode;
}

/** Botão principal das janelas de entrada e cadastro. */
export const AuthButton = forwardRef<HTMLButtonElement, AuthButtonProps>(
  ({ className, variant = 'primary', loading, loadingText, icon, children, disabled, ...props }, ref) => (
    <button ref={ref} disabled={disabled || loading} className={cn('fd-submit', className)} data-variant={variant} {...props}>
      {loading ? <><Loader2 size={19} className="animate-spin" aria-hidden />{loadingText || children}</> : <>{icon}{children}</>}
    </button>
  ),
);
AuthButton.displayName = 'AuthButton';

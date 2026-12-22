import { forwardRef, useId, useState, type InputHTMLAttributes, type ReactNode } from 'react';
import { Eye, EyeOff } from 'lucide-react';
import { cn } from '@/lib/utils';

interface AuthInputProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'size'> {
  label?: string;
  error?: string;
  icon?: ReactNode;
  rightIcon?: ReactNode;
  isPassword?: boolean;
  /** Login usa "current-password"; cadastro e troca usam "new-password". */
  passwordContext?: 'login' | 'new';
  variant?: 'default' | 'centered';
}

export const AuthInput = forwardRef<HTMLInputElement, AuthInputProps>(
  ({ className, label, error, icon, rightIcon, isPassword, passwordContext = 'new', variant = 'default', type, id, ...props }, ref) => {
    const [show, setShow] = useState(false);
    const autoId = useId();
    const fieldId = id ?? autoId;
    return (
      <div className="fd-field" data-variant={variant} data-error={!!error}>
        {label && <label htmlFor={fieldId}>{label}</label>}
        <div>
          {icon && <span className="fd-field-i">{icon}</span>}
          <input
            ref={ref}
            id={fieldId}
            type={isPassword ? (show ? 'text' : 'password') : type}
            autoComplete={isPassword ? (passwordContext === 'login' ? 'current-password' : 'new-password') : undefined}
            aria-invalid={!!error}
            aria-describedby={error ? `${fieldId}-e` : undefined}
            className={cn(className)}
            {...props}
          />
          {isPassword ? (
            <button type="button" aria-label={show ? 'Ocultar senha' : 'Mostrar senha'} aria-pressed={show} onClick={() => setShow(!show)}>
              {show ? <EyeOff size={20} /> : <Eye size={20} />}
            </button>
          ) : rightIcon && <span className="fd-field-r">{rightIcon}</span>}
        </div>
        {error && <p id={`${fieldId}-e`} role="alert">{error}</p>}
      </div>
    );
  },
);
AuthInput.displayName = 'AuthInput';

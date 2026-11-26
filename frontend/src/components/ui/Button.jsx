import { forwardRef } from 'react';

const VARIANTS = {
  primary:
    'bg-cobalt-500 text-white hover:bg-cobalt-600 shadow-card hover:shadow-cardHover disabled:bg-cobalt-300',
  gold: 'bg-grad-gold text-ink-950 hover:brightness-105 shadow-card',
  outline:
    'border border-ink-900/15 text-ink-900 hover:border-cobalt-500 hover:text-cobalt-600 bg-white',
  ghost: 'text-ink-900 hover:bg-ink-900/5',
  danger: 'bg-red-600 text-white hover:bg-red-700',
};

const SIZES = {
  sm: 'px-3 py-1.5 text-sm rounded-lg',
  md: 'px-5 py-2.5 text-sm rounded-xl',
  lg: 'px-7 py-3.5 text-base rounded-xl',
};

const Button = forwardRef(
  ({ variant = 'primary', size = 'md', className = '', loading, children, disabled, ...rest }, ref) => {
    return (
      <button
        ref={ref}
        disabled={disabled || loading}
        className={`inline-flex items-center justify-center gap-2 whitespace-nowrap font-semibold transition-all duration-200 disabled:cursor-not-allowed disabled:opacity-70 ${VARIANTS[variant]} ${SIZES[size]} ${className}`}
        {...rest}
      >
        {loading && (
          <span className="h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent" />
        )}
        {children}
      </button>
    );
  }
);

Button.displayName = 'Button';
export default Button;

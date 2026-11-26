import { forwardRef, useState } from 'react';
import { FiEye, FiEyeOff } from 'react-icons/fi';

const Input = forwardRef(({ label, error, type = 'text', icon: Icon, className = '', ...rest }, ref) => {
  const [show, setShow] = useState(false);
  const isPassword = type === 'password';
  const inputType = isPassword ? (show ? 'text' : 'password') : type;

  return (
    <label className={`block ${className}`}>
      {label && <span className="mb-1.5 block text-sm font-medium text-ink-900">{label}</span>}
      <div className="relative">
        {Icon && (
          <Icon className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-ink-900/40" size={18} />
        )}
        <input
          ref={ref}
          type={inputType}
          className={`w-full rounded-xl border bg-white px-4 py-2.5 text-sm text-ink-900 outline-none transition-colors placeholder:text-ink-900/35 ${
            Icon ? 'pl-11' : ''
          } ${isPassword ? 'pr-11' : ''} ${
            error ? 'border-red-400 focus:border-red-500' : 'border-ink-900/15 focus:border-cobalt-500'
          }`}
          {...rest}
        />
        {isPassword && (
          <button
            type="button"
            tabIndex={-1}
            onClick={() => setShow((s) => !s)}
            className="absolute right-3.5 top-1/2 -translate-y-1/2 text-ink-900/40 hover:text-ink-900/70"
          >
            {show ? <FiEyeOff size={18} /> : <FiEye size={18} />}
          </button>
        )}
      </div>
      {error && <span className="mt-1 block text-xs font-medium text-red-500">{error}</span>}
    </label>
  );
});

Input.displayName = 'Input';
export default Input;

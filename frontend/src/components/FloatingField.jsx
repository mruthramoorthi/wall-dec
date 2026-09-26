import { useState, forwardRef } from 'react';

/**
 * FloatingField — Google Material Outlined Floating Label Input / Textarea
 *
 * The placeholder rests inside the input box when empty and animates ("pops up")
 * onto the top border notch on focus or when containing text.
 */
const FloatingField = forwardRef(function FloatingField({
  label,
  required = false,
  type = 'text',
  value,
  onChange,
  placeholder,
  error,
  helperText,
  className = '',
  style = {},
  inputStyle = {},
  suffix,
  prefix,
  isTextarea = false,
  rows = 3,
  children,
  ...rest
}, ref) {
  const [showPassword, setShowPassword] = useState(false);
  const [isFocused, setIsFocused] = useState(false);

  const isPassword = type === 'password';
  const effectiveType = isPassword ? (showPassword ? 'text' : 'password') : type;
  const hasValue = value !== undefined && value !== null && String(value).length > 0;
  const isActive = isFocused || hasValue || type === 'date' || type === 'time';

  return (
    <div
      className={`google-float-field ${isTextarea ? 'is-textarea' : ''} ${isActive ? 'is-active' : ''} ${hasValue ? 'has-value' : ''} ${error ? 'has-error' : ''} ${className}`}
      style={style}
    >
      {/* If custom children (like NumericInput) are provided, render them */}
      {children ? (
        children
      ) : isTextarea ? (
        <textarea
          ref={ref}
          value={value ?? ''}
          onChange={onChange}
          placeholder=" "
          rows={rows}
          onFocus={(e) => {
            setIsFocused(true);
            rest.onFocus?.(e);
          }}
          onBlur={(e) => {
            setIsFocused(false);
            rest.onBlur?.(e);
          }}
          style={inputStyle}
          {...rest}
        />
      ) : (
        <input
          ref={ref}
          type={effectiveType}
          value={value ?? ''}
          onChange={onChange}
          placeholder=" "
          onFocus={(e) => {
            setIsFocused(true);
            rest.onFocus?.(e);
          }}
          onBlur={(e) => {
            setIsFocused(false);
            rest.onBlur?.(e);
          }}
          style={{
            paddingRight: (isPassword || suffix) ? '2.4rem' : undefined,
            ...inputStyle
          }}
          {...rest}
        />
      )}

      {/* Floating Label with Google Outlined notch */}
      {label && (
        <label className="google-float-label">
          {label}
          {required && <span className="required-star">*</span>}
        </label>
      )}

      {/* Password Eye Toggle */}
      {isPassword && (
        <button
          type="button"
          tabIndex={-1}
          className="google-field-suffix"
          onClick={() => setShowPassword((prev) => !prev)}
          title={showPassword ? 'Hide password' : 'Show password'}
          aria-label={showPassword ? 'Hide password' : 'Show password'}
          style={{
            background: 'none',
            border: 'none',
            padding: '0.2rem',
            cursor: 'pointer',
            color: 'var(--text-muted)',
            display: 'flex',
            alignItems: 'center'
          }}
        >
          {showPassword ? (
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24" />
              <line x1="1" y1="1" x2="23" y2="23" />
            </svg>
          ) : (
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
              <circle cx="12" cy="12" r="3" />
            </svg>
          )}
        </button>
      )}

      {/* Optional Suffix Action or Icon */}
      {!isPassword && suffix && (
        <div className="google-field-suffix">
          {suffix}
        </div>
      )}

      {/* Field Error / Helper */}
      {error && (
        <span className="field-error-text" style={{ fontSize: '0.75rem', color: '#ef4444', marginTop: '0.25rem', paddingLeft: '0.25rem' }}>
          {error}
        </span>
      )}
      {!error && helperText && (
        <span className="field-helper-text" style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: '0.25rem', paddingLeft: '0.25rem' }}>
          {helperText}
        </span>
      )}
    </div>
  );
});

export default FloatingField;

import FloatingField from './FloatingField.jsx';

export default function PasswordInput({
  label,
  value,
  onChange,
  placeholder = 'Password',
  required = false,
  style = {},
  className = '',
  name,
  id,
  autoComplete,
  error,
  helperText,
  ...rest
}) {
  return (
    <FloatingField
      type="password"
      label={label || placeholder}
      value={value}
      onChange={onChange}
      required={required}
      name={name}
      id={id}
      autoComplete={autoComplete}
      className={className}
      style={style}
      error={error}
      helperText={helperText}
      {...rest}
    />
  );
}

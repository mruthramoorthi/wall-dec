import FloatingField from './FloatingField.jsx';

// Enforces "number with or without decimal" at the keystroke level, not just
// on submit (per SRS section 7). Supports Google Material Outlined Floating Label via label prop.
export default function NumericInput({ value, onChange, placeholder, label, style, inputStyle, ...rest }) {
  const handleChange = (e) => {
    const v = e.target.value;
    if (v === '' || /^\d*\.?\d*$/.test(v)) {
      onChange(v);
    }
  };

  if (label) {
    return (
      <FloatingField
        label={label}
        value={value}
        onChange={handleChange}
        inputMode="decimal"
        style={style}
        inputStyle={{ textAlign: 'right', ...inputStyle }}
        {...rest}
      />
    );
  }

  return (
    <input
      type="text"
      inputMode="decimal"
      value={value}
      onChange={handleChange}
      placeholder={placeholder}
      style={{ textAlign: 'right', ...style }}
      {...rest}
    />
  );
}

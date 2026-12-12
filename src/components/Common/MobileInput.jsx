import { validateIndianMobile } from '../../utils/validation';

export default function MobileInput({
  label,
  value,
  onChange,
  t,
  required = true,
  placeholder,
  id,
}) {
  const validation = validateIndianMobile(value);
  const showError = (value !== '' || required) && !validation.isValid && value !== '';

  const errorMessage = validation.errorCode
    ? t?.validation?.[validation.errorCode] || t?.validation?.invalidPrefix
    : '';

  return (
    <div className="form-group">
      {label && (
        <label className="form-label" htmlFor={id}>
          {label} {required && <span style={{ color: '#dc2626' }}>*</span>}
        </label>
      )}
      <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
        <span
          style={{
            padding: '10px 10px',
            background: '#f1f5f9',
            border: '1px solid #e2e8f0',
            borderRadius: 8,
            fontSize: '0.88rem',
            fontWeight: 700,
            color: '#0b1f3a',
          }}
        >
          +91
        </span>
        <input
          id={id}
          type="tel"
          inputMode="numeric"
          className={`form-control ${showError ? 'input-error' : validation.isValid ? 'input-valid' : ''}`}
          style={{ flex: 1, minWidth: 0 }}
          placeholder={placeholder || t?.sos?.phonePlaceholder}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          aria-invalid={showError}
        />
      </div>
      {showError && (
        <span className="field-error-text" role="alert">
          {errorMessage}
        </span>
      )}
    </div>
  );
}

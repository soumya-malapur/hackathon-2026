/**
 * Strict Indian Mobile Number Validation
 * - Must be exactly 10 digits
 * - Must start with 6, 7, 8, or 9
 * - Rejects alphabetic characters, < 10 digits, and > 10 digits
 */
export function validateIndianMobile(value) {
  const raw = String(value ?? '').trim();

  if (!raw) {
    return {
      isValid: false,
      errorCode: 'required',
    };
  }

  if (/[^0-9]/.test(raw)) {
    return {
      isValid: false,
      errorCode: 'alpha',
    };
  }

  if (raw.length < 10) {
    return {
      isValid: false,
      errorCode: 'tooShort',
    };
  }

  if (raw.length > 10) {
    return {
      isValid: false,
      errorCode: 'tooLong',
    };
  }

  if (!/^[6-9]\d{9}$/.test(raw)) {
    return {
      isValid: false,
      errorCode: 'invalidPrefix',
    };
  }

  return {
    isValid: true,
    errorCode: null,
  };
}

export function maskMobileNumber(mobile) {
  const digits = String(mobile ?? '').replace(/\D/g, '');
  if (digits.length < 4) return '******';
  return `XXXXXX${digits.slice(-4)}`;
}

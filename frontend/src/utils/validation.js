import { ALLOWED_DOC_TYPES, ALLOWED_DOC_EXTENSIONS, MAX_FILE_SIZE_BYTES, MAX_FILE_SIZE_MB } from './constants';

export const isRequired = (value) =>
  value === undefined || value === null || String(value).trim() === '' ? 'This field is required' : '';

export const isValidName = (value) => {
  if (!value || !value.trim()) return 'Name is required';
  if (value.trim().length < 2) return 'Name must be at least 2 characters';
  if (value.trim().length > 100) return 'Name must be 100 characters or fewer';
  if (!/^[A-Za-z\s.'-]+$/.test(value.trim())) return 'Name can only contain letters and spaces';
  return '';
};

export const isValidPhone = (value) => {
  if (!value || !value.trim()) return 'Phone number is required';
  if (!/^[6-9]\d{9}$/.test(value.trim())) return 'Enter a valid 10-digit Indian mobile number';
  return '';
};

export const isValidEmail = (value) => {
  if (!value) return ''; // optional field
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim())) return 'Enter a valid email address';
  return '';
};

export const isValidDate = (value) => {
  if (!value) return 'Date is required';
  if (isNaN(new Date(value).getTime())) return 'Enter a valid date';
  return '';
};

export const isNonNegativeNumber = (value, label = 'Value') => {
  if (value === '' || value === null || value === undefined) return `${label} is required`;
  if (isNaN(value)) return `${label} must be a number`;
  if (Number(value) < 0) return `${label} cannot be negative`;
  return '';
};

export const isPositiveNumber = (value, label = 'Value') => {
  if (value === '' || value === null || value === undefined) return `${label} is required`;
  if (isNaN(value)) return `${label} must be a number`;
  if (Number(value) <= 0) return `${label} must be greater than 0`;
  return '';
};

export const isValidRoomNumber = (value) => {
  if (!value || !value.trim()) return 'Room number is required';
  if (value.trim().length > 10) return 'Room number must be 10 characters or fewer';
  if (!/^[A-Za-z0-9-]+$/.test(value.trim())) return 'Room number can only contain letters, numbers and hyphens';
  return '';
};

// floors: [{ id, name }]. excludeId skips the floor being renamed.
export const validateFloorName = (value, floors = [], excludeId = null) => {
  const name = (value || '').trim();
  if (!name) return 'Floor name is required';
  if (name.length > 30) return 'Floor name must be 30 characters or fewer';
  if (floors.some((f) => f.id !== excludeId && f.name.toLowerCase() === name.toLowerCase())) {
    return 'This floor already exists';
  }
  return '';
};

export function formatBytes(bytes) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

// Validates a single File object against the shared upload rules.
// Returns an error string, or '' when the file is acceptable.
export function validateFile(file) {
  if (!file) return '';
  if (!ALLOWED_DOC_TYPES.includes(file.type)) {
    return `Unsupported file type. Allowed: ${ALLOWED_DOC_EXTENSIONS.join(', ')}`;
  }
  if (file.size > MAX_FILE_SIZE_BYTES) {
    return `File is too large. Maximum size is ${MAX_FILE_SIZE_MB}MB.`;
  }
  return '';
}

// Runs a map of { field: [validatorFns] } against a values object and returns
// a { field: errorMessage } map containing only the fields that failed.
export function validateForm(values, validatorMap) {
  const errors = {};
  Object.entries(validatorMap).forEach(([field, validators]) => {
    for (const validate of validators) {
      const message = validate(values[field]);
      if (message) {
        errors[field] = message;
        break;
      }
    }
  });
  return errors;
}

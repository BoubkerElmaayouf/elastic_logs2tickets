/**
 * Safe nested property getter
 * Returns undefined instead of throwing for missing properties
 */
export function safeGet(obj, path, defaultValue = undefined) {
  if (!obj || typeof obj !== 'object') {
    return defaultValue;
  }

  const keys = path.split('.');
  let current = obj;

  for (const key of keys) {
    if (current == null || typeof current !== 'object') {
      return defaultValue;
    }
    current = current[key];
  }

  return current !== undefined ? current : defaultValue;
}

/**
 * Extract array from nested structure
 */
export function safeGetArray(obj, path, defaultValue = []) {
  const result = safeGet(obj, path, defaultValue);
  return Array.isArray(result) ? result : defaultValue;
}

/**
 * Extract string value safely
 */
export function safeGetString(obj, path, defaultValue = '') {
  const result = safeGet(obj, path, defaultValue);
  return typeof result === 'string' ? result : defaultValue;
}

/**
 * Extract number safely
 */
export function safeGetNumber(obj, path, defaultValue = 0) {
  const result = safeGet(obj, path, defaultValue);
  return typeof result === 'number' ? result : defaultValue;
}

/**
 * Check if value exists and is not empty
 */
export function hasValue(value) {
  return value !== null && value !== undefined && value !== '';
}

/**
 * Filter out empty/null values from object
 */
export function filterEmpty(obj) {
  if (!obj || typeof obj !== 'object') {
    return obj;
  }

  const filtered = {};
  for (const [key, value] of Object.entries(obj)) {
    if (hasValue(value)) {
      filtered[key] = value;
    }
  }
  return filtered;
}

export default {
  safeGet,
  safeGetArray,
  safeGetString,
  safeGetNumber,
  hasValue,
  filterEmpty,
};

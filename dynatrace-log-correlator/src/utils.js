export function safeGet(obj, path, defaultValue = undefined) {
  if (!obj || typeof obj !== 'object') return defaultValue;
  
  const keys = path.split('.');
  let current = obj;
  
  for (const key of keys) {
    if (current == null) return defaultValue;
    current = current[key];
  }
  
  return current !== undefined ? current : defaultValue;
}

export function safeGetString(obj, path, defaultValue = '') {
  const result = safeGet(obj, path, defaultValue);
  return typeof result === 'string' ? result : defaultValue;
}

export function hasValue(value) {
  return value !== null && value !== undefined && value !== '';
}

export function filterEmpty(obj) {
  const filtered = {};
  for (const [key, value] of Object.entries(obj || {})) {
    if (hasValue(value)) {
      filtered[key] = value;
    }
  }
  return filtered;
}

/**
 * Deep clone an object
 */
export function deepClone(obj) {
  if (obj === null || typeof obj !== 'object') {
    return obj;
  }

  if (obj instanceof Date) {
    return new Date(obj.getTime());
  }

  if (obj instanceof Array) {
    return obj.map(item => deepClone(item));
  }

  if (obj instanceof Object) {
    const cloned = {};
    for (const key in obj) {
      if (obj.hasOwnProperty(key)) {
        cloned[key] = deepClone(obj[key]);
      }
    }
    return cloned;
  }

  return obj;
}

/**
 * Merge objects deeply
 */
export function deepMerge(target, source) {
  const result = { ...target };

  for (const key in source) {
    if (source.hasOwnProperty(key)) {
      if (
        source[key] &&
        typeof source[key] === 'object' &&
        !Array.isArray(source[key]) &&
        result[key] &&
        typeof result[key] === 'object' &&
        !Array.isArray(result[key])
      ) {
        result[key] = deepMerge(result[key], source[key]);
      } else {
        result[key] = source[key];
      }
    }
  }

  return result;
}

/**
 * Format timestamp to ISO string
 */
export function formatTimestamp(timestamp) {
  if (!timestamp) {
    return undefined;
  }

  if (typeof timestamp === 'string') {
    return timestamp;
  }

  if (typeof timestamp === 'number') {
    return new Date(timestamp).toISOString();
  }

  if (timestamp instanceof Date) {
    return timestamp.toISOString();
  }

  return undefined;
}

/**
 * Parse timestamp to milliseconds
 */
export function parseTimestamp(timestamp) {
  if (!timestamp) {
    return undefined;
  }

  if (typeof timestamp === 'number') {
    return timestamp;
  }

  if (typeof timestamp === 'string') {
    try {
      return new Date(timestamp).getTime();
    } catch {
      return undefined;
    }
  }

  if (timestamp instanceof Date) {
    return timestamp.getTime();
  }

  return undefined;
}

/**
 * Calculate time difference in milliseconds
 */
export function getTimeDiffMs(startTime, endTime) {
  const startMs = parseTimestamp(startTime);
  const endMs = parseTimestamp(endTime);

  if (!startMs || !endMs) {
    return undefined;
  }

  return endMs - startMs;
}

/**
 * Extend time window by factor
 */
export function extendTimeWindow(startTime, endTime, factor = 2) {
  const startMs = parseTimestamp(startTime);
  const endMs = parseTimestamp(endTime);

  if (!startMs || !endMs) {
    return { startTime, endTime };
  }

  const diff = endMs - startMs;
  const extension = diff * (factor - 1) / 2;

  return {
    startTime: formatTimestamp(startMs - extension),
    endTime: formatTimestamp(endMs + extension),
  };
}

export default {
  deepClone,
  deepMerge,
  formatTimestamp,
  parseTimestamp,
  getTimeDiffMs,
  extendTimeWindow,
};

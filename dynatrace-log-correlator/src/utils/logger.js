import config from '../config/env.js';

const LOG_LEVELS = {
  debug: 0,
  info: 1,
  warn: 2,
  error: 3,
};

const currentLevel = LOG_LEVELS[config.service.logLevel] || LOG_LEVELS.info;

export const logger = {
  debug: (message, data) => {
    if (currentLevel <= LOG_LEVELS.debug) {
      console.log(`[DEBUG] ${message}`, data || '');
    }
  },

  info: (message, data) => {
    if (currentLevel <= LOG_LEVELS.info) {
      console.log(`[INFO] ${message}`, data || '');
    }
  },

  warn: (message, data) => {
    if (currentLevel <= LOG_LEVELS.warn) {
      console.warn(`[WARN] ${message}`, data || '');
    }
  },

  error: (message, error) => {
    if (currentLevel <= LOG_LEVELS.error) {
      console.error(`[ERROR] ${message}`, error || '');
    }
  },
};

export default logger;

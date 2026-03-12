import dotenv from 'dotenv';

dotenv.config();

export const config = {
  elasticsearch: {
    url: process.env.ELASTICSEARCH_URL || 'http://localhost:9200',
    index: process.env.ELASTICSEARCH_INDEX || 'logs-*',
    username: process.env.ELASTICSEARCH_USERNAME || undefined,
    password: process.env.ELASTICSEARCH_PASSWORD || undefined,
  },
  service: {
    logLevel: process.env.LOG_LEVEL || 'info',
    maxLogsPerLayer: parseInt(process.env.MAX_LOGS_PER_LAYER || '100', 10),
    timeWindowExtensionFactor: parseFloat(process.env.TIME_WINDOW_EXTENSION_FACTOR || '2'),
  },
  fallback: {
    enabled: process.env.ENABLE_FALLBACK_STRATEGY !== 'false',
    maxLayers: parseInt(process.env.FALLBACK_MAX_LAYERS || '5', 10),
  },
};

export default config;

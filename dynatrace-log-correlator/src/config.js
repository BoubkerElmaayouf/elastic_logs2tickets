import dotenv from 'dotenv';

dotenv.config();

export const config = {
  elasticsearch: {
    url: process.env.ELASTICSEARCH_URL || 'http://localhost:9200',
    index: process.env.ELASTICSEARCH_INDEX || 'logs-*',
    username: process.env.ELASTICSEARCH_USERNAME,
    password: process.env.ELASTICSEARCH_PASSWORD,
  },
  maxLogsPerLayer: parseInt(process.env.MAX_LOGS_PER_LAYER || '100', 10),
  timeWindowExtensionFactor: parseFloat(process.env.TIME_WINDOW_EXTENSION_FACTOR || '2'),
};

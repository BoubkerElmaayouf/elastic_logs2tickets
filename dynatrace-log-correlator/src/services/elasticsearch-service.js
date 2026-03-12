import axios from 'axios';
import logger from '../utils/logger.js';

/**
 * Elasticsearch service for searching logs
 */
export class ElasticsearchService {
  constructor(config = {}) {
    this.url = config.url || 'http://localhost:9200';
    this.index = config.index || 'logs-*';
    this.username = config.username;
    this.password = config.password;

    // Build base config for axios
    this.axiosConfig = {
      baseURL: this.url,
      timeout: 10000,
      headers: {
        'Content-Type': 'application/json',
      },
    };

    // Add basic auth if provided
    if (this.username && this.password) {
      this.axiosConfig.auth = {
        username: this.username,
        password: this.password,
      };
    }

    logger.debug('Elasticsearch service initialized', {
      url: this.url,
      index: this.index,
      authenticated: !!this.username,
    });
  }

  /**
   * Execute search query against Elasticsearch
   */
  async search(queryPayload) {
    const searchUrl = `/${this.index}/_search`;

    logger.debug('Executing Elasticsearch search', {
      url: searchUrl,
      querySize: JSON.stringify(queryPayload).length,
    });

    try {
      const response = await axios.post(searchUrl, queryPayload, this.axiosConfig);

      logger.debug('Elasticsearch search successful', {
        hitsTotal: response.data.hits.total.value,
        hitsReturned: response.data.hits.hits.length,
      });

      return {
        success: true,
        total: response.data.hits.total.value,
        hits: response.data.hits.hits || [],
        took: response.data.took,
      };
    } catch (error) {
      logger.error('Elasticsearch search failed', {
        message: error.message,
        code: error.code,
        status: error.response?.status,
      });

      return {
        success: false,
        total: 0,
        hits: [],
        error: {
          message: error.message,
          status: error.response?.status || 'unknown',
          code: error.code,
        },
      };
    }
  }

  /**
   * Test connection to Elasticsearch
   */
  async testConnection() {
    try {
      const response = await axios.get('/', this.axiosConfig);

      logger.info('Elasticsearch connection successful', {
        version: response.data.version?.number,
      });

      return {
        success: true,
        version: response.data.version?.number,
      };
    } catch (error) {
      logger.error('Elasticsearch connection failed', {
        message: error.message,
        code: error.code,
        status: error.response?.status,
      });

      return {
        success: false,
        error: error.message,
      };
    }
  }
}

export default ElasticsearchService;

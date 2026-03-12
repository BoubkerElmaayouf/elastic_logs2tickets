import DynatraceProblemExtractor from '../extractors/dynatrace-problem-extractor.js';
import CorrelationContext from '../models/correlation-context.js';
import QueryBuilder from '../core/query-builder.js';
import ElasticsearchService from '../services/elasticsearch-service.js';
import FallbackStrategy from '../core/fallback-strategy.js';
import logger from '../utils/logger.js';

/**
 * Main correlation engine orchestrating the entire flow
 */
export class CorrelationEngine {
  constructor(config = {}) {
    this.config = config;
    this.elasticsearchService = new ElasticsearchService(config.elasticsearch || {});
    this.queryBuilder = new QueryBuilder(config.queryBuilder || {});
    this.fallbackStrategy = new FallbackStrategy(config.fallback || {});
  }

  /**
   * Main entry point: correlate Dynatrace problem and find matching logs
   */
  async correlate(dynatraceProblemPayload) {
    logger.info('Starting correlation engine');

    try {
      // Step 1: Extract and normalize Dynatrace payload
      logger.debug('Step 1: Extracting Dynatrace problem fields');
      const context = DynatraceProblemExtractor.extract(dynatraceProblemPayload);

      if (!context.hasMinimumFields()) {
        logger.error('Extracted context has insufficient fields for correlation');
        return {
          success: false,
          error: 'Insufficient correlation fields extracted from Dynatrace payload',
          correlationContext: context.toObject(),
          logs: [],
          correlationSummary: {
            attemptedLayers: [],
            selectedLayer: 'NONE',
            totalCollectedLogs: 0,
          },
        };
      }

      logger.info('Extraction successful', {
        fieldsCount: context.getPrioritizedFields().length,
        summary: context.getSummary(),
      });

      // Step 2: Test Elasticsearch connectivity
      logger.debug('Step 2: Testing Elasticsearch connection');
      const connectionTest = await this.elasticsearchService.testConnection();

      if (!connectionTest.success) {
        logger.error('Elasticsearch connection failed');
        return {
          success: false,
          error: `Elasticsearch connection failed: ${connectionTest.error}`,
          correlationContext: context.toObject(),
          logs: [],
          correlationSummary: {
            attemptedLayers: [],
            selectedLayer: 'NONE',
            totalCollectedLogs: 0,
          },
        };
      }

      logger.info('Elasticsearch connection successful', {
        version: connectionTest.version,
      });

      // Step 3: Execute fallback strategy
      logger.debug('Step 3: Executing fallback correlation strategy');
      const result = await this.fallbackStrategy.execute(
        context,
        this.queryBuilder,
        this.elasticsearchService,
      );

      logger.info('Correlation engine completed', {
        success: result.success,
        logsCollected: result.logs.length,
        selectedLayer: result.correlationSummary.selectedLayer,
      });

      return result;
    } catch (error) {
      logger.error('Correlation engine error', error);

      return {
        success: false,
        error: `Correlation engine error: ${error.message}`,
        logs: [],
        correlationSummary: {
          attemptedLayers: [],
          selectedLayer: 'NONE',
          totalCollectedLogs: 0,
        },
      };
    }
  }
}

export default CorrelationEngine;

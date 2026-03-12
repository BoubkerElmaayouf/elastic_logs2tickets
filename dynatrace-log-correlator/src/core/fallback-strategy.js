import logger from '../utils/logger.js';

/**
 * Fallback strategy execution - tries correlation layers in sequence
 */
export class FallbackStrategy {
  constructor(config = {}) {
    this.config = {
      enabled: config.enabled !== false,
      maxLayers: config.maxLayers || 5,
      minResults: config.minResults || 1,
    };
  }

  /**
   * Execute fallback strategy with correlation context and query builder
   */
  async execute(context, queryBuilder, elasticsearchService) {
    logger.info('Starting layered fallback correlation strategy');

    const results = [];
    let selectedLayer = null;
    let finalLogs = [];

    // Layer 1: Exact trace/span correlation
    if (this.config.maxLayers >= 1) {
      logger.info('Attempting Layer 1: Exact trace/span correlation');
      const query = queryBuilder.buildLayer1Query(context);

      if (query) {
        const searchResult = await elasticsearchService.search(query);
        results.push({
          layer: 'L1_EXACT_TRACE',
          layerName: 'Exact Trace/Span Correlation',
          hitCount: searchResult.total,
          attempted: true,
          success: searchResult.success,
          queryUsed: query,
        });

        if (searchResult.success && searchResult.total >= this.config.minResults) {
          selectedLayer = 'L1_EXACT_TRACE';
          finalLogs = searchResult.hits;
          logger.info(`Layer 1 succeeded: found ${searchResult.total} logs`);
          return this._buildResult(selectedLayer, results, finalLogs, context);
        }

        logger.info(`Layer 1 returned ${searchResult.total} logs, continuing to Layer 2`);
      } else {
        results.push({
          layer: 'L1_EXACT_TRACE',
          layerName: 'Exact Trace/Span Correlation',
          hitCount: 0,
          attempted: false,
          skipped: 'No span/trace IDs available',
        });
      }
    }

    // Layer 2: Service/entity correlation
    if (this.config.maxLayers >= 2) {
      logger.info('Attempting Layer 2: Service/entity correlation');
      const query = queryBuilder.buildLayer2Query(context);

      if (query) {
        const searchResult = await elasticsearchService.search(query);
        results.push({
          layer: 'L2_SERVICE_CONTEXT',
          layerName: 'Service/Entity Correlation',
          hitCount: searchResult.total,
          attempted: true,
          success: searchResult.success,
          queryUsed: query,
        });

        if (searchResult.success && searchResult.total >= this.config.minResults) {
          selectedLayer = 'L2_SERVICE_CONTEXT';
          finalLogs = searchResult.hits;
          logger.info(`Layer 2 succeeded: found ${searchResult.total} logs`);
          return this._buildResult(selectedLayer, results, finalLogs, context);
        }

        logger.info(`Layer 2 returned ${searchResult.total} logs, continuing to Layer 3`);
      } else {
        results.push({
          layer: 'L2_SERVICE_CONTEXT',
          layerName: 'Service/Entity Correlation',
          hitCount: 0,
          attempted: false,
          skipped: 'No service/entity names available',
        });
      }
    }

    // Layer 3: Message/root cause correlation
    if (this.config.maxLayers >= 3) {
      logger.info('Attempting Layer 3: Message/root cause correlation');
      const query = queryBuilder.buildLayer3Query(context);

      if (query) {
        const searchResult = await elasticsearchService.search(query);
        results.push({
          layer: 'L3_MESSAGE_MATCH',
          layerName: 'Message/Root Cause Correlation',
          hitCount: searchResult.total,
          attempted: true,
          success: searchResult.success,
          queryUsed: query,
        });

        if (searchResult.success && searchResult.total >= this.config.minResults) {
          selectedLayer = 'L3_MESSAGE_MATCH';
          finalLogs = searchResult.hits;
          logger.info(`Layer 3 succeeded: found ${searchResult.total} logs`);
          return this._buildResult(selectedLayer, results, finalLogs, context);
        }

        logger.info(`Layer 3 returned ${searchResult.total} logs, continuing to Layer 4`);
      } else {
        results.push({
          layer: 'L3_MESSAGE_MATCH',
          layerName: 'Message/Root Cause Correlation',
          hitCount: 0,
          attempted: false,
          skipped: 'No message/root cause text available',
        });
      }
    }

    // Layer 4: Broad operational correlation
    if (this.config.maxLayers >= 4) {
      logger.info('Attempting Layer 4: Broad operational correlation');
      const query = queryBuilder.buildLayer4Query(context);

      if (query) {
        const searchResult = await elasticsearchService.search(query);
        results.push({
          layer: 'L4_BROAD_CONTEXT',
          layerName: 'Broad Operational Correlation',
          hitCount: searchResult.total,
          attempted: true,
          success: searchResult.success,
          queryUsed: query,
        });

        if (searchResult.success && searchResult.total >= this.config.minResults) {
          selectedLayer = 'L4_BROAD_CONTEXT';
          finalLogs = searchResult.hits;
          logger.info(`Layer 4 succeeded: found ${searchResult.total} logs`);
          return this._buildResult(selectedLayer, results, finalLogs, context);
        }

        logger.info(`Layer 4 returned ${searchResult.total} logs, continuing to Layer 5`);
      } else {
        results.push({
          layer: 'L4_BROAD_CONTEXT',
          layerName: 'Broad Operational Correlation',
          hitCount: 0,
          attempted: false,
          skipped: 'No broad correlatable fields available',
        });
      }
    }

    // Layer 5: Last safe fallback
    if (this.config.maxLayers >= 5) {
      logger.info('Attempting Layer 5: Last safe fallback');
      const query = queryBuilder.buildLayer5Query(context);

      if (query) {
        const searchResult = await elasticsearchService.search(query);
        results.push({
          layer: 'L5_LAST_FALLBACK',
          layerName: 'Last Safe Fallback',
          hitCount: searchResult.total,
          attempted: true,
          success: searchResult.success,
          queryUsed: query,
        });

        if (searchResult.success && searchResult.total >= this.config.minResults) {
          selectedLayer = 'L5_LAST_FALLBACK';
          finalLogs = searchResult.hits;
          logger.info(`Layer 5 succeeded: found ${searchResult.total} logs`);
          return this._buildResult(selectedLayer, results, finalLogs, context);
        }

        logger.info(`Layer 5 returned ${searchResult.total} logs`);
      } else {
        results.push({
          layer: 'L5_LAST_FALLBACK',
          layerName: 'Last Safe Fallback',
          hitCount: 0,
          attempted: false,
          skipped: 'No correlatable fields available',
        });
      }
    }

    // No logs found at any layer
    logger.warn('All correlation layers exhausted with no results');
    return this._buildResult(selectedLayer, results, finalLogs, context, false);
  }

  /**
   * Build final result object
   */
  _buildResult(selectedLayer, layerResults, finalLogs, context, success = true) {
    return {
      success,
      correlationSummary: {
        attemptedLayers: layerResults,
        selectedLayer: selectedLayer || 'NONE',
        totalCollectedLogs: finalLogs.length,
      },
      correlationContext: context.toObject(),
      logs: finalLogs.map(hit => this._formatLog(hit)),
    };
  }

  /**
   * Format individual log entry
   */
  _formatLog(hit) {
    const source = hit._source || {};

    return {
      timestamp: source['@timestamp'],
      message: source.message,
      serviceName: source.service?.name,
      traceId: source.traceId,
      spanId: source.spanId,
      namespace: source['k8s.namespace.name'],
      cluster: source['k8s.cluster.name'],
      level: source.level,
      logger: source.logger?.name,
      raw: source,
    };
  }
}

export default FallbackStrategy;

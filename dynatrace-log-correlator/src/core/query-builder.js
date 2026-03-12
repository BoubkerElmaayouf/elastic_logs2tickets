import { hasValue } from '../utils/safe-get.js';
import { parseTimestamp, extendTimeWindow } from '../utils/object-utils.js';
import logger from '../utils/logger.js';

/**
 * Build Elasticsearch queries for different correlation layers
 */
export class QueryBuilder {
  constructor(config = {}) {
    this.config = {
      maxLogsPerLayer: config.maxLogsPerLayer || 100,
      timeWindowExtensionFactor: config.timeWindowExtensionFactor || 2,
    };
  }

  /**
   * Build Layer 1: Strongest exact correlation with span/trace IDs
   */
  buildLayer1Query(context) {
    const query = {
      bool: {
        must: [],
        filter: [],
      },
    };

    if (hasValue(context.spanId)) {
      query.bool.must.push({
        term: { 'spanId.keyword': context.spanId },
      });
    }

    if (hasValue(context.traceId)) {
      query.bool.must.push({
        term: { 'traceId.keyword': context.traceId },
      });
    }

    // If we have trace/span IDs, add strict time window
    if (query.bool.must.length > 0 && hasValue(context.startTime) && hasValue(context.endTime)) {
      query.bool.filter.push({
        range: {
          '@timestamp': {
            gte: context.startTime,
            lte: context.endTime,
          },
        },
      });
    }

    // If we have namespace or cluster, add them
    if (hasValue(context.namespace)) {
      query.bool.filter.push({
        term: { 'k8s.namespace.name.keyword': context.namespace },
      });
    }

    if (hasValue(context.cluster)) {
      query.bool.filter.push({
        term: { 'k8s.cluster.name.keyword': context.cluster },
      });
    }

    // Only return Layer 1 if we have at least one strong identifier
    if (query.bool.must.length > 0) {
      logger.debug('Built Layer 1 query (exact trace/span correlation)');
      return this._wrapQuery(query);
    }

    return null;
  }

  /**
   * Build Layer 2: Strong service/entity correlation
   */
  buildLayer2Query(context) {
    const query = {
      bool: {
        must: [],
        filter: [],
      },
    };

    // Add service name as must condition
    if (hasValue(context.serviceName)) {
      query.bool.must.push({
        term: { 'service.name.keyword': context.serviceName },
      });
    } else if (hasValue(context.entityName)) {
      // Fallback to entity name
      query.bool.must.push({
        match: { 'service.name': context.entityName },
      });
    }

    // Time window filter
    if (hasValue(context.startTime) && hasValue(context.endTime)) {
      query.bool.filter.push({
        range: {
          '@timestamp': {
            gte: context.startTime,
            lte: context.endTime,
          },
        },
      });
    }

    // Optional namespace/cluster refinements
    if (hasValue(context.namespace)) {
      query.bool.filter.push({
        term: { 'k8s.namespace.name.keyword': context.namespace },
      });
    }

    if (hasValue(context.cluster)) {
      query.bool.filter.push({
        term: { 'k8s.cluster.name.keyword': context.cluster },
      });
    }

    if (query.bool.must.length > 0) {
      logger.debug('Built Layer 2 query (service/entity correlation)');
      return this._wrapQuery(query);
    }

    return null;
  }

  /**
   * Build Layer 3: Message/root cause correlation
   */
  buildLayer3Query(context) {
    const query = {
      bool: {
        should: [],
        filter: [],
        minimum_should_match: 1,
      },
    };

    // Add text-based matches
    if (hasValue(context.rootCause)) {
      query.bool.should.push({
        match_phrase: { message: context.rootCause },
      });
      query.bool.should.push({
        match: { message: context.rootCause },
      });
    }

    if (hasValue(context.title)) {
      query.bool.should.push({
        match: { message: context.title },
      });
    }

    // Keep service/entity if available
    if (hasValue(context.serviceName)) {
      query.bool.filter.push({
        term: { 'service.name.keyword': context.serviceName },
      });
    } else if (hasValue(context.entityName)) {
      query.bool.filter.push({
        match: { 'service.name': context.entityName },
      });
    }

    // Time window - still strict but reasonable
    if (hasValue(context.startTime) && hasValue(context.endTime)) {
      query.bool.filter.push({
        range: {
          '@timestamp': {
            gte: context.startTime,
            lte: context.endTime,
          },
        },
      });
    }

    if (query.bool.should.length > 0) {
      logger.debug('Built Layer 3 query (message/root cause correlation)');
      return this._wrapQuery(query);
    }

    return null;
  }

  /**
   * Build Layer 4: Broad operational correlation
   */
  buildLayer4Query(context) {
    const query = {
      bool: {
        should: [],
        filter: [],
        minimum_should_match: 1,
      },
    };

    // Service name is a should match
    if (hasValue(context.serviceName)) {
      query.bool.should.push({
        term: { 'service.name.keyword': context.serviceName },
      });
    }

    if (hasValue(context.entityName)) {
      query.bool.should.push({
        match: { 'service.name': context.entityName },
      });
    }

    if (hasValue(context.processGroupName)) {
      query.bool.should.push({
        match: { 'process.name': context.processGroupName },
      });
    }

    // Broader text matching
    if (hasValue(context.rootCause)) {
      query.bool.should.push({
        match: { message: context.rootCause },
      });
    }

    if (hasValue(context.title)) {
      query.bool.should.push({
        match: { message: context.title },
      });
    }

    // Extended time window
    if (hasValue(context.startTime) && hasValue(context.endTime)) {
      const extended = extendTimeWindow(
        context.startTime,
        context.endTime,
        this.config.timeWindowExtensionFactor,
      );

      query.bool.filter.push({
        range: {
          '@timestamp': {
            gte: extended.startTime,
            lte: extended.endTime,
          },
        },
      });
    }

    if (query.bool.should.length > 0) {
      logger.debug('Built Layer 4 query (broad operational correlation)');
      return this._wrapQuery(query);
    }

    return null;
  }

  /**
   * Build Layer 5: Last safe fallback
   */
  buildLayer5Query(context) {
    const query = {
      bool: {
        should: [],
        minimum_should_match: 1,
      },
    };

    // Use only the most meaningful identifiers
    const fields = context.getPrioritizedFields().slice(0, 3);

    fields.forEach(field => {
      if (field.name === 'spanId' || field.name === 'traceId') {
        query.bool.should.push({
          term: { [`${field.name}.keyword`]: field.value },
        });
      } else if (field.name === 'serviceName') {
        query.bool.should.push({
          term: { 'service.name.keyword': field.value },
        });
      } else {
        query.bool.should.push({
          match: { message: field.value },
        });
      }
    });

    if (query.bool.should.length > 0) {
      logger.debug('Built Layer 5 query (last fallback)');
      return this._wrapQuery(query);
    }

    return null;
  }

  /**
   * Wrap query with top-level structure
   */
  _wrapQuery(query) {
    return {
      query,
      size: this.config.maxLogsPerLayer,
      sort: [{ '@timestamp': { order: 'asc' } }],
    };
  }
}

export default QueryBuilder;

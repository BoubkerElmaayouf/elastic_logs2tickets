import {
  safeGet,
  safeGetArray,
  safeGetString,
  hasValue,
} from '../utils/safe-get.js';
import { formatTimestamp } from '../utils/object-utils.js';
import CorrelationContext from '../models/correlation-context.js';
import logger from '../utils/logger.js';

/**
 * Extract useful correlation fields from Dynatrace problem payload
 */
export class DynatraceProblemExtractor {
  /**
   * Extract and normalize Dynatrace problem payload
   */
  static extract(payload) {
    logger.debug('Extracting fields from Dynatrace payload');

    if (!payload || typeof payload !== 'object') {
      logger.error('Invalid payload: expected object');
      return new CorrelationContext();
    }

    const context = new CorrelationContext({
      problemId: this._extractProblemId(payload),
      title: this._extractTitle(payload),
      rootCause: this._extractRootCause(payload),
      serviceName: this._extractServiceName(payload),
      namespace: this._extractNamespace(payload),
      cluster: this._extractCluster(payload),
      spanId: this._extractSpanId(payload),
      traceId: this._extractTraceId(payload),
      startTime: this._extractStartTime(payload),
      endTime: this._extractEndTime(payload),
      entityName: this._extractEntityName(payload),
      processGroupName: this._extractProcessGroupName(payload),
      processGroupInstanceId: this._extractProcessGroupInstanceId(payload),
      tags: this._extractTags(payload),
      customDimensions: this._extractCustomDimensions(payload),
      rawPayload: payload,
    });

    logger.debug('Extraction complete', {
      fieldsExtracted: context.getPrioritizedFields().length,
      summary: context.getSummary(),
    });

    return context;
  }

  static _extractProblemId(payload) {
    return safeGetString(payload, 'id') ||
           safeGetString(payload, 'problemId') ||
           safeGetString(payload, 'problem.id');
  }

  static _extractTitle(payload) {
    return safeGetString(payload, 'title') ||
           safeGetString(payload, 'displayName') ||
           safeGetString(payload, 'problem.title');
  }

  static _extractRootCause(payload) {
    return safeGetString(payload, 'rootCauseEntity.name') ||
           safeGetString(payload, 'rootCause.description') ||
           safeGetString(payload, 'rootCause.message') ||
           safeGetString(payload, 'problem.rootCauseEntity.name');
  }

  static _extractServiceName(payload) {
    // Check various possible paths for service name
    const service = 
      safeGetString(payload, 'affectedEntity.serviceName') ||
      safeGetString(payload, 'service.name') ||
      safeGetString(payload, 'affectedEntities[0].serviceName') ||
      safeGetString(payload, 'rootCauseEntity.serviceName');

    if (service) return service;

    // Try to extract from affected entities array
    const affectedEntities = safeGetArray(payload, 'affectedEntities', []);
    if (affectedEntities.length > 0) {
      return safeGetString(affectedEntities[0], 'serviceName');
    }

    return undefined;
  }

  static _extractNamespace(payload) {
    return safeGetString(payload, 'kubernetes.namespace') ||
           safeGetString(payload, 'k8s.namespace.name') ||
           safeGetString(payload, 'affectedEntity.kubernetesNamespace') ||
           safeGetString(payload, 'namespace');
  }

  static _extractCluster(payload) {
    return safeGetString(payload, 'kubernetes.cluster') ||
           safeGetString(payload, 'k8s.cluster.name') ||
           safeGetString(payload, 'affectedEntity.kubernetesCluster') ||
           safeGetString(payload, 'cluster');
  }

  static _extractSpanId(payload) {
    return safeGetString(payload, 'spanId') ||
           safeGetString(payload, 'span.id') ||
           safeGetString(payload, 'tracing.spanId');
  }

  static _extractTraceId(payload) {
    return safeGetString(payload, 'traceId') ||
           safeGetString(payload, 'trace.id') ||
           safeGetString(payload, 'tracing.traceId');
  }

  static _extractStartTime(payload) {
    const startTime = safeGet(payload, 'startTime') ||
                      safeGet(payload, 'timeframe.start') ||
                      safeGet(payload, 'timing.startTime') ||
                      safeGet(payload, 'start');

    return formatTimestamp(startTime);
  }

  static _extractEndTime(payload) {
    const endTime = safeGet(payload, 'endTime') ||
                    safeGet(payload, 'timeframe.end') ||
                    safeGet(payload, 'timing.endTime') ||
                    safeGet(payload, 'end');

    return formatTimestamp(endTime);
  }

  static _extractEntityName(payload) {
    return safeGetString(payload, 'affectedEntity.name') ||
           safeGetString(payload, 'entity.name') ||
           safeGetString(payload, 'rootCauseEntity.name') ||
           safeGetString(payload, 'affectedEntities[0].name');
  }

  static _extractProcessGroupName(payload) {
    return safeGetString(payload, 'affectedEntity.processGroupName') ||
           safeGetString(payload, 'processGroup.name') ||
           safeGetString(payload, 'processGroupName');
  }

  static _extractProcessGroupInstanceId(payload) {
    return safeGetString(payload, 'affectedEntity.processGroupInstanceId') ||
           safeGetString(payload, 'processGroup.instanceId') ||
           safeGetString(payload, 'processGroupInstanceId');
  }

  static _extractTags(payload) {
    const tags = safeGet(payload, 'tags', {});
    if (typeof tags === 'object' && !Array.isArray(tags)) {
      return tags;
    }

    // If tags is an array, convert to object
    if (Array.isArray(tags)) {
      const tagObj = {};
      tags.forEach(tag => {
        if (typeof tag === 'string') {
          const [key, value] = tag.split(':');
          if (key) tagObj[key.trim()] = value ? value.trim() : true;
        } else if (typeof tag === 'object' && tag.key) {
          tagObj[tag.key] = tag.value || true;
        }
      });
      return tagObj;
    }

    return {};
  }

  static _extractCustomDimensions(payload) {
    const dims = safeGet(payload, 'customDimensions', {});
    if (typeof dims === 'object' && !Array.isArray(dims)) {
      return dims;
    }

    // If custom dimensions is an array, convert to object
    if (Array.isArray(dims)) {
      const dimObj = {};
      dims.forEach(dim => {
        if (typeof dim === 'object' && dim.key) {
          dimObj[dim.key] = dim.value;
        }
      });
      return dimObj;
    }

    return {};
  }
}

export default DynatraceProblemExtractor;

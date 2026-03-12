import { hasValue, filterEmpty } from '../utils/safe-get.js';

/**
 * CorrelationContext represents normalized extracted fields from Dynatrace payload
 * used for Elasticsearch correlation
 */
export class CorrelationContext {
  constructor(data = {}) {
    this.problemId = data.problemId || undefined;
    this.title = data.title || undefined;
    this.rootCause = data.rootCause || undefined;
    this.serviceName = data.serviceName || undefined;
    this.namespace = data.namespace || undefined;
    this.cluster = data.cluster || undefined;
    this.spanId = data.spanId || undefined;
    this.traceId = data.traceId || undefined;
    this.startTime = data.startTime || undefined;
    this.endTime = data.endTime || undefined;
    this.entityName = data.entityName || undefined;
    this.processGroupName = data.processGroupName || undefined;
    this.processGroupInstanceId = data.processGroupInstanceId || undefined;
    this.tags = data.tags || {};
    this.customDimensions = data.customDimensions || {};
    this.rawPayload = data.rawPayload || {};
  }

  /**
   * Get all non-empty fields as object
   */
  toObject() {
    return filterEmpty({
      problemId: this.problemId,
      title: this.title,
      rootCause: this.rootCause,
      serviceName: this.serviceName,
      namespace: this.namespace,
      cluster: this.cluster,
      spanId: this.spanId,
      traceId: this.traceId,
      startTime: this.startTime,
      endTime: this.endTime,
      entityName: this.entityName,
      processGroupName: this.processGroupName,
      processGroupInstanceId: this.processGroupInstanceId,
      tags: Object.keys(this.tags).length > 0 ? this.tags : undefined,
      customDimensions: Object.keys(this.customDimensions).length > 0 ? this.customDimensions : undefined,
    });
  }

  /**
   * Prioritized list of available fields for correlation
   */
  getPrioritizedFields() {
    return [
      { name: 'spanId', value: this.spanId },
      { name: 'traceId', value: this.traceId },
      { name: 'serviceName', value: this.serviceName },
      { name: 'entityName', value: this.entityName },
      { name: 'namespace', value: this.namespace },
      { name: 'cluster', value: this.cluster },
      { name: 'processGroupName', value: this.processGroupName },
      { name: 'rootCause', value: this.rootCause },
      { name: 'title', value: this.title },
      { name: 'problemId', value: this.problemId },
    ].filter(f => hasValue(f.value));
  }

  /**
   * Check if minimum required fields exist for correlation
   */
  hasMinimumFields() {
    return (
      hasValue(this.serviceName) ||
      hasValue(this.spanId) ||
      hasValue(this.traceId) ||
      hasValue(this.entityName) ||
      hasValue(this.rootCause)
    );
  }

  /**
   * Get a readable summary
   */
  getSummary() {
    return {
      hasSpanId: hasValue(this.spanId),
      hasTraceId: hasValue(this.traceId),
      hasServiceName: hasValue(this.serviceName),
      hasEntityName: hasValue(this.entityName),
      hasNamespace: hasValue(this.namespace),
      hasCluster: hasValue(this.cluster),
      hasTimeWindow: hasValue(this.startTime) && hasValue(this.endTime),
      hasRootCause: hasValue(this.rootCause),
      fieldCount: this.getPrioritizedFields().length,
    };
  }
}

export default CorrelationContext;

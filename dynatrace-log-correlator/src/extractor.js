import { safeGet, safeGetString, filterEmpty } from './utils.js';

export function extractDynatraceFields(payload) {
  return filterEmpty({
    problemId: safeGetString(payload, 'id') || safeGetString(payload, 'problemId'),
    title: safeGetString(payload, 'title') || safeGetString(payload, 'displayName'),
    rootCause: safeGetString(payload, 'rootCauseEntity.name') || safeGetString(payload, 'rootCause.description'),
    serviceName: safeGetString(payload, 'affectedEntity.serviceName') || safeGetString(payload, 'service.name'),
    entityName: safeGetString(payload, 'affectedEntity.name') || safeGetString(payload, 'entity.name'),
    namespace: safeGetString(payload, 'kubernetes.namespace') || safeGetString(payload, 'k8s.namespace.name'),
    cluster: safeGetString(payload, 'kubernetes.cluster') || safeGetString(payload, 'k8s.cluster.name'),
    spanId: safeGetString(payload, 'spanId') || safeGetString(payload, 'span.id'),
    traceId: safeGetString(payload, 'traceId') || safeGetString(payload, 'trace.id'),
    startTime: formatTime(safeGet(payload, 'startTime') || safeGet(payload, 'timeframe.start')),
    endTime: formatTime(safeGet(payload, 'endTime') || safeGet(payload, 'timeframe.end')),
  });
}

function formatTime(time) {
  if (!time) return undefined;
  if (typeof time === 'string') return time;
  if (typeof time === 'number') return new Date(time).toISOString();
  if (time instanceof Date) return time.toISOString();
  return undefined;
}

import { extractDynatraceFields } from './extractor.js';
import { buildQueries } from './query-builder.js';
import { ElasticsearchService } from './elasticsearch.js';

export async function correlate(payload, esConfig) {
  // Step 1: Extract fields from Dynatrace payload
  const fields = extractDynatraceFields(payload);

  // Step 2: Check minimum fields
  if (!fields.serviceName && !fields.spanId && !fields.traceId && !fields.entityName) {
    return {
      success: false,
      error: 'No correlatable fields found in payload',
      logs: [],
      layers: [],
    };
  }

  // Step 3: Initialize Elasticsearch service
  const es = new ElasticsearchService(esConfig);
  
  const connTest = await es.testConnection();
  if (!connTest.success) {
    return {
      success: false,
      error: `Elasticsearch connection failed: ${connTest.error}`,
      logs: [],
      layers: [],
    };
  }

  // Step 4: Build all queries
  const queries = buildQueries(fields);

  // Step 5: Execute fallback strategy
  const layers = ['layer1', 'layer2', 'layer3', 'layer4', 'layer5'];
  let selectedLayer = null;
  let resultLogs = [];

  for (const layer of layers) {
    const query = queries[layer];
    
    if (!query) {
      continue;
    }

    const result = await es.search(query);

    if (result.success && result.total > 0) {
      selectedLayer = layer;
      resultLogs = result.hits.map(hit => ({
        timestamp: hit._source?.['@timestamp'],
        message: hit._source?.message,
        serviceName: hit._source?.service?.name,
        traceId: hit._source?.traceId,
        spanId: hit._source?.spanId,
        namespace: hit._source?.['k8s.namespace.name'],
        cluster: hit._source?.['k8s.cluster.name'],
        raw: hit._source,
      }));
      break;
    }
  }

  return {
    success: selectedLayer !== null,
    selectedLayer,
    fields,
    logs: resultLogs,
    logsCount: resultLogs.length,
  };
}

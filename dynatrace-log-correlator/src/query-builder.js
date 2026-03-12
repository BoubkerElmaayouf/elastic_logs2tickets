import { hasValue } from './utils.js';

export function buildQueries(fields) {
  return {
    layer1: buildLayer1(fields),
    layer2: buildLayer2(fields),
    layer3: buildLayer3(fields),
    layer4: buildLayer4(fields),
    layer5: buildLayer5(fields),
  };
}

function buildLayer1(fields) {
  const must = [];
  const filter = [];

  if (hasValue(fields.spanId)) {
    must.push({ term: { 'spanId.keyword': fields.spanId } });
  }
  
  if (hasValue(fields.traceId)) {
    must.push({ term: { 'traceId.keyword': fields.traceId } });
  }

  if (must.length === 0) return null;

  if (hasValue(fields.startTime) && hasValue(fields.endTime)) {
    filter.push({
      range: {
        '@timestamp': {
          gte: fields.startTime,
          lte: fields.endTime,
        },
      },
    });
  }

  if (hasValue(fields.namespace)) {
    filter.push({ term: { 'k8s.namespace.name.keyword': fields.namespace } });
  }

  if (hasValue(fields.cluster)) {
    filter.push({ term: { 'k8s.cluster.name.keyword': fields.cluster } });
  }

  return { query: { bool: { must, filter } }, size: 100, sort: [{ '@timestamp': 'asc' }] };
}

function buildLayer2(fields) {
  const must = [];
  const filter = [];

  if (hasValue(fields.serviceName)) {
    must.push({ term: { 'service.name.keyword': fields.serviceName } });
  } else if (hasValue(fields.entityName)) {
    must.push({ match: { 'service.name': fields.entityName } });
  }

  if (must.length === 0) return null;

  if (hasValue(fields.startTime) && hasValue(fields.endTime)) {
    filter.push({
      range: {
        '@timestamp': {
          gte: fields.startTime,
          lte: fields.endTime,
        },
      },
    });
  }

  if (hasValue(fields.namespace)) {
    filter.push({ term: { 'k8s.namespace.name.keyword': fields.namespace } });
  }

  if (hasValue(fields.cluster)) {
    filter.push({ term: { 'k8s.cluster.name.keyword': fields.cluster } });
  }

  return { query: { bool: { must, filter } }, size: 100, sort: [{ '@timestamp': 'asc' }] };
}

function buildLayer3(fields) {
  const should = [];
  const filter = [];

  if (hasValue(fields.rootCause)) {
    should.push({ match_phrase: { message: fields.rootCause } });
    should.push({ match: { message: fields.rootCause } });
  }

  if (hasValue(fields.title)) {
    should.push({ match: { message: fields.title } });
  }

  if (should.length === 0) return null;

  if (hasValue(fields.serviceName)) {
    filter.push({ term: { 'service.name.keyword': fields.serviceName } });
  }

  if (hasValue(fields.startTime) && hasValue(fields.endTime)) {
    filter.push({
      range: {
        '@timestamp': {
          gte: fields.startTime,
          lte: fields.endTime,
        },
      },
    });
  }

  return { query: { bool: { should, filter, minimum_should_match: 1 } }, size: 100, sort: [{ '@timestamp': 'asc' }] };
}

function buildLayer4(fields) {
  const should = [];
  const filter = [];

  if (hasValue(fields.serviceName)) {
    should.push({ term: { 'service.name.keyword': fields.serviceName } });
  }

  if (hasValue(fields.entityName)) {
    should.push({ match: { 'service.name': fields.entityName } });
  }

  if (hasValue(fields.rootCause)) {
    should.push({ match: { message: fields.rootCause } });
  }

  if (hasValue(fields.title)) {
    should.push({ match: { message: fields.title } });
  }

  if (should.length === 0) return null;

  if (hasValue(fields.startTime) && hasValue(fields.endTime)) {
    const start = new Date(fields.startTime);
    const end = new Date(fields.endTime);
    const diff = end - start;
    const extended = diff * 2;

    filter.push({
      range: {
        '@timestamp': {
          gte: new Date(start - extended).toISOString(),
          lte: new Date(end + extended).toISOString(),
        },
      },
    });
  }

  return { query: { bool: { should, filter, minimum_should_match: 1 } }, size: 100, sort: [{ '@timestamp': 'asc' }] };
}

function buildLayer5(fields) {
  const should = [];

  const prioritized = [
    { name: 'spanId', value: fields.spanId, type: 'term' },
    { name: 'traceId', value: fields.traceId, type: 'term' },
    { name: 'serviceName', value: fields.serviceName, type: 'term' },
    { name: 'entityName', value: fields.entityName, type: 'match' },
    { name: 'rootCause', value: fields.rootCause, type: 'match' },
    { name: 'title', value: fields.title, type: 'match' },
  ];

  for (const field of prioritized.slice(0, 3)) {
    if (!hasValue(field.value)) continue;

    if (field.type === 'term') {
      should.push({ term: { [`${field.name}.keyword`]: field.value } });
    } else {
      should.push({ match: { message: field.value } });
    }
  }

  if (should.length === 0) return null;

  return { query: { bool: { should, minimum_should_match: 1 } }, size: 100, sort: [{ '@timestamp': 'asc' }] };
}

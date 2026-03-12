import CorrelationEngine from './core/correlation-engine.js';
import config from './config/env.js';

/**
 * Main app export - can be used as library
 */
export async function runCorrelation(dynatraceProblemPayload) {
  const engine = new CorrelationEngine({
    elasticsearch: config.elasticsearch,
    queryBuilder: {
      maxLogsPerLayer: config.service.maxLogsPerLayer,
      timeWindowExtensionFactor: config.service.timeWindowExtensionFactor,
    },
    fallback: {
      enabled: config.fallback.enabled,
      maxLayers: config.fallback.maxLayers,
    },
  });

  return engine.correlate(dynatraceProblemPayload);
}

export { CorrelationEngine, config };

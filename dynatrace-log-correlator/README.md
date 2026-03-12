# Dynatrace Log Correlator

Simple, efficient log correlation service that takes a Dynatrace webhook payload and finds matching logs in Elasticsearch.

## Setup

```bash
npm install
cp .env.example .env
# Edit .env with your Elasticsearch URL
```

## Usage

```bash
node test.js /path/to/dynatrace-payload.json
```

**Example:**
```bash
node test.js ./examples/payload1.json
```

## How It Works

1. **Extract** - Reads Dynatrace webhook payload, extracts correlation fields (spanId, traceId, serviceName, etc.)
2. **Build Queries** - Creates 5 fallback Elasticsearch queries (from precise to broad)
3. **Search** - Tries each query layer until logs are found
4. **Return** - Returns matched logs with metadata

## Fallback Layers

- **Layer 1**: Exact trace/span IDs (highest precision)
- **Layer 2**: Service name + time window
- **Layer 3**: Error message matching
- **Layer 4**: Broad matching with extended time
- **Layer 5**: Last resort (top fields)

## Output

```json
{
  "success": true,
  "selectedLayer": "layer2",
  "fields": {
    "spanId": "...",
    "traceId": "...",
    "serviceName": "user-service",
    ...
  },
  "logs": [
    {
      "timestamp": "...",
      "message": "...",
      "serviceName": "user-service",
      "raw": {...}
    }
  ],
  "logsCount": 42
}
```

## Configuration (.env)

```
ELASTICSEARCH_URL=http://localhost:9200
ELASTICSEARCH_INDEX=logs-*
ELASTICSEARCH_USERNAME=
ELASTICSEARCH_PASSWORD=
```

## Project Structure

```
src/
├── index.js           # Main correlation function
├── config.js          # Config loader
├── extractor.js       # Dynatrace payload extraction
├── query-builder.js   # Elasticsearch query generation
├── elasticsearch.js   # ES client
└── utils.js           # Helper functions

test.js               # Simple test runner
```

## Dependencies

- axios - HTTP client
- dotenv - Config management

That's it. Simple and efficient.

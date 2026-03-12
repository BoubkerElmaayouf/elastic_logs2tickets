# Getting Started

## Step 1: Extract and Start Docker

```bash
unzip dynatrace-log-correlator.zip
cd dynatrace-log-correlator

# Start Elasticsearch + Correlator container
docker-compose up -d

# Wait for Elasticsearch to be healthy (watch the logs)
docker-compose logs -f elasticsearch
# Wait until you see: "Cluster health status changed from [YELLOW] to [GREEN]"
```

Then press `Ctrl+C` to stop watching logs.

## Step 2: Add Your Dynatrace Webhook Payload

Create a folder for your payloads:
```bash
mkdir -p payloads
```

Place your Dynatrace webhook JSON file there:
```bash
cp /path/to/your/dynatrace-problem.json payloads/my-payload.json
```

Or use the example:
```bash
# This already exists in examples/payload1.json
```

## Step 3: Run the Correlation

```bash
# Run with example payload
docker-compose exec correlator node test.js ./examples/payload1.json

# Or with your own payload
docker-compose exec correlator node test.js ./payloads/my-payload.json
```

You'll see JSON output with the matched logs.

## Step 4: Stop Everything

```bash
docker-compose down
```

To also delete Elasticsearch data:
```bash
docker-compose down -v
```

---

## What's Happening

1. **Elasticsearch** starts on `http://localhost:9200` (stores logs)
2. **Correlator** container starts (your Node.js app)
3. You give it a Dynatrace payload file
4. It searches Elasticsearch for matching logs
5. Returns the logs it found

## Quick Commands Reference

```bash
# View logs
docker-compose logs -f

# View only Elasticsearch logs
docker-compose logs -f elasticsearch

# View only correlator logs
docker-compose logs -f correlator

# Stop all services
docker-compose down

# Rebuild the image if you change code
docker-compose build

# Run a command in the container
docker-compose exec correlator node test.js ./examples/payload1.json

# Get shell access to the container
docker-compose exec correlator sh
```

## If Elasticsearch Doesn't Start

```bash
# Check the logs
docker-compose logs elasticsearch

# Check if port 9200 is already in use
lsof -i :9200

# Kill the process if needed
kill -9 <PID>

# Try again
docker-compose up -d
```

## Example Payloads

Two examples are included:
- `examples/payload1.json` - Has spanId + traceId (tests Layer 1)
- `examples/payload2.json` - Has service + error message (tests Layer 2/3)

Test them:
```bash
docker-compose exec correlator node test.js ./examples/payload1.json
docker-compose exec correlator node test.js ./examples/payload2.json
```

---

**That's it! You're ready to go.**

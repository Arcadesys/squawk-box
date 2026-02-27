# Squawk Box Architecture

## Overview

Squawk Box demonstrates agentic AI communication patterns across multiple channels (Discord, voice, SMS/phone). This document explains the technical architecture and design decisions.

## System Components

### 1. Communication Channels

**Discord Integration** (`discord/client.js`)
- REST API for sending messages and files
- Designed to work with Discord Gateway WebSocket (not included in POC)
- Handles message formatting and file uploads

**ElevenLabs TTS** (`voice/elevenlabs.js`)
- Text-to-speech generation
- Audio caching for efficiency
- Multiple voice profiles
- Streaming and file-based generation

**Twilio SMS/Voice** (`twilio/client.js`, `twilio/webhook-server.js`)
- Inbound/outbound SMS
- Interactive voice response (IVR) menus
- Voice transcription
- Number-based authorization

### 2. Task Management

**Todo Manager** (`todos/todo-manager.js`)
- CRUD operations for tasks
- JSON file storage (POC only - use database in production)
- Unified interface for all channels
- Structured schema (see `todos/schema.md`)

### 3. Configuration

**Global Config** (`config.json`)
- Channel definitions
- Phone number authorization
- Voice preferences
- Storage paths

**Environment Variables** (`.env`)
- API credentials
- Secrets management
- Service endpoints

## Data Flow

### Example: Adding a Todo via SMS

```
1. User sends SMS to Twilio number
   │
   ├─► Twilio receives message
   │
   ├─► Webhook POST to /sms endpoint
   │
   ├─► webhook-server.js validates sender
   │
   ├─► Calls handleIncomingSMS()
   │
   ├─► Parses message text
   │
   ├─► Calls todo-manager.js to add task
   │
   ├─► Returns TwiML response
   │
   └─► Twilio sends confirmation SMS
```

### Example: Voice Announcement to Discord

```
1. Agent receives command to announce
   │
   ├─► Calls elevenlabs.generateSpeechCached()
   │
   ├─► Check cache for existing audio
   │
   ├─► If not cached, call ElevenLabs API
   │
   ├─► Save to audio-cache/
   │
   ├─► Calls discord.sendFile()
   │
   └─► Audio posted to Discord channel
```

## Design Patterns

### 1. Separation of Concerns

Each integration is isolated in its own module:
- `discord/` - Discord API operations
- `voice/` - TTS generation
- `twilio/` - Telephony operations
- `todos/` - Data management

This allows:
- Independent testing
- Easy replacement of services
- Clear interfaces

### 2. Configuration-Driven

Behavior controlled via `config.json`:
- No hardcoded channel IDs
- Easy addition of new users/channels
- Environment-specific settings

### 3. Caching Strategy

Voice audio is cached to reduce:
- API calls (cost reduction)
- Latency (faster responses)
- Bandwidth usage

Cache key: MD5 of (text + options)

### 4. Authorization Model

Twilio uses number-based authorization:
```json
{
  "+15555551234": {
    "name": "User Name",
    "canAddTodos": true,
    "canReceiveReminders": true,
    "canReceiveCalls": true
  }
}
```

Simple but effective for POC. Production should use:
- OAuth/JWT tokens
- User accounts
- Role-based access control

## Scalability Considerations

### Current Limitations (POC)

1. **Storage**: JSON files don't scale
   - Replace with PostgreSQL/MongoDB
   - Add migrations system
   - Implement proper indexes

2. **Webhooks**: Single-threaded HTTP server
   - Use Express/Fastify
   - Add request queuing
   - Implement rate limiting

3. **Caching**: File-based cache
   - Use Redis for distributed cache
   - Add TTL and eviction policies
   - Implement cache warming

4. **Error Handling**: Basic try/catch
   - Add retry logic with exponential backoff
   - Implement circuit breakers
   - Add dead letter queues

### Production Architecture

```
┌──────────────────────────────────────────────────────┐
│                   Load Balancer                       │
└───────────┬──────────────────────────────────────────┘
            │
            ▼
┌───────────────────────────────────────────────────────┐
│              Application Servers (N)                   │
│  ┌─────────┐  ┌─────────┐  ┌─────────┐  ┌─────────┐ │
│  │ Worker 1│  │ Worker 2│  │ Worker 3│  │ Worker N│ │
│  └─────────┘  └─────────┘  └─────────┘  └─────────┘ │
└───────────┬───────────────────────────────────────────┘
            │
            ▼
┌───────────────────────────────────────────────────────┐
│                  Message Queue (RabbitMQ)             │
└───────────┬───────────────────────────────────────────┘
            │
            ├─► Discord Events
            ├─► Twilio Webhooks
            ├─► Voice Generation Jobs
            └─► Scheduled Tasks
            │
            ▼
┌───────────────────────────────────────────────────────┐
│                   Data Layer                          │
│  ┌──────────┐  ┌──────────┐  ┌──────────┐           │
│  │PostgreSQL│  │   Redis  │  │   S3     │           │
│  │  (todos) │  │  (cache) │  │  (audio) │           │
│  └──────────┘  └──────────┘  └──────────┘           │
└───────────────────────────────────────────────────────┘
```

## Security Architecture

### Current (POC)

- Environment variables for secrets
- Phone number whitelist
- No authentication on webhooks
- No encryption at rest
- No audit logging

### Production Requirements

1. **Secrets Management**
   - Use AWS Secrets Manager / Vault
   - Rotate credentials regularly
   - Never log secrets

2. **Authentication**
   - JWT tokens for API access
   - HMAC validation for webhooks
   - OAuth for user login

3. **Authorization**
   - Role-based access control (RBAC)
   - Permission scopes per user
   - Resource-level permissions

4. **Encryption**
   - TLS for all API calls
   - Encryption at rest for sensitive data
   - End-to-end encryption for voice

5. **Audit Logging**
   - Log all API calls
   - Track user actions
   - Monitor for anomalies

6. **Rate Limiting**
   - Per-user quotas
   - IP-based throttling
   - Adaptive rate limiting

## Monitoring and Observability

### Recommended Stack

- **Metrics**: Prometheus + Grafana
- **Logs**: ELK Stack (Elasticsearch, Logstash, Kibana)
- **Tracing**: OpenTelemetry
- **Alerts**: PagerDuty / OpsGenie

### Key Metrics

- API response times (p50, p95, p99)
- Error rates by service
- Queue depths
- Cache hit rates
- Voice generation latency
- SMS delivery rates
- Webhook processing time

## Extension Points

### Adding New Communication Channels

1. Create new module in root (e.g., `slack/`)
2. Implement client with standard interface:
   ```javascript
   {
     sendMessage(channel, content),
     sendFile(channel, filePath),
     // ... other methods
   }
   ```
3. Add configuration to `config.json`
4. Update `index.js` to load module

### Adding New AI Capabilities

The architecture supports easy integration of:
- Image generation (DALL-E, Midjourney)
- Speech-to-text (Whisper, AssemblyAI)
- Translation (Google Translate, DeepL)
- Sentiment analysis
- Content moderation

Pattern:
1. Create module in appropriate directory
2. Define clear interface
3. Add to config
4. Export from `index.js`

## Testing Strategy

### Unit Tests

Test each module in isolation:
```javascript
// Example: voice/elevenlabs.test.js
describe('ElevenLabs TTS', () => {
  it('should generate speech from text', async () => {
    const buffer = await generateSpeech('Hello world');
    expect(buffer).toBeInstanceOf(Buffer);
  });
});
```

### Integration Tests

Test interactions between modules:
```javascript
// Example: integration.test.js
describe('SMS to Todo flow', () => {
  it('should add todo from SMS', async () => {
    const result = handleIncomingSMS('+15555551234', 'Buy milk');
    expect(result.success).toBe(true);

    const todos = getTodos();
    expect(todos).toContainEqual(expect.objectContaining({
      title: 'Buy milk'
    }));
  });
});
```

### End-to-End Tests

Test complete workflows with real APIs (staging):
- Send test SMS
- Verify webhook receives it
- Check todo added to database
- Confirm response SMS sent

## Performance Characteristics

### Latency Budget

- Discord message send: < 500ms
- Voice generation (uncached): < 3s
- Voice generation (cached): < 100ms
- SMS send: < 1s
- Todo CRUD operations: < 50ms
- Webhook processing: < 200ms

### Throughput

POC can handle:
- ~10 requests/second
- Limited by API rate limits:
  - ElevenLabs: 40 requests/min (free tier)
  - Twilio: 1 SMS/sec (default)
  - Discord: 50 requests/sec (global)

Production with proper architecture:
- 1000+ requests/second
- Horizontal scaling
- Queue-based load leveling

## Cost Analysis

### API Costs (Monthly Estimate)

**ElevenLabs**
- Free tier: 10,000 characters/month
- Paid tier: $5/month for 30,000 characters
- Average message: 100 characters
- Cost per message: ~$0.0017

**Twilio**
- SMS: $0.0075/message
- Voice: $0.0085/minute
- Phone number: $1.15/month

**Discord**
- Free (no API costs)

**Infrastructure**
- POC: $0 (runs on existing hardware)
- Production: ~$200-500/month
  - App servers: $100-200
  - Database: $50-100
  - Redis: $20-50
  - S3: $10-20
  - Monitoring: $20-30

## Conclusion

Squawk Box demonstrates key architectural patterns for multi-channel AI assistants:

✓ Modular design
✓ Configuration-driven behavior
✓ Clean separation of concerns
✓ Extensible architecture
✓ Clear upgrade path to production

The POC proves feasibility. Production deployment requires:
- Database backend
- Message queuing
- Load balancing
- Security hardening
- Monitoring infrastructure

This architecture scales from prototype to production while maintaining code clarity and extensibility.

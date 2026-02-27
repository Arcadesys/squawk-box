# Squawk Box

**Multi-channel communication assistant with voice synthesis and SMS integration.**

A proof-of-concept demonstrating AI-powered communication workflows across Discord, voice (ElevenLabs), and SMS/phone (Twilio). Built to showcase agentic AI patterns in real-world communication scenarios.

## Overview

Squawk Box is an AI assistant that:
- Monitors Discord channels and responds contextually
- Generates natural voice messages with ElevenLabs TTS
- Sends/receives SMS and handles phone calls via Twilio
- Manages task lists across all communication channels
- Maintains conversation context and user preferences

## Features

### Discord Integration
- Real-time message monitoring via WebSocket Gateway
- Channel-specific behavior and trigger words
- Image viewing and reply handling
- Rich embed formatting

### Voice Synthesis (ElevenLabs)
- Natural text-to-speech with multiple voices
- Audio posting to Discord channels
- Configurable voice profiles
- Streaming and file-based generation

### Telephony (Twilio)
- Inbound/outbound SMS
- Interactive voice response (IVR) menus
- Voice transcription for task capture
- Authorized number authentication

### Task Management
- Unified task list across all channels
- Add todos via Discord, SMS, or voice
- Scheduled reminders (SMS/Discord)
- Structured JSON storage

## Architecture

```
┌──────────────────────────────────────────────────────┐
│                    Squawk Box                         │
│                   (Claude Agent)                      │
└───────┬──────────────────┬──────────────────┬────────┘
        │                  │                  │
        ▼                  ▼                  ▼
┌──────────────┐  ┌──────────────┐  ┌──────────────┐
│   Discord    │  │  ElevenLabs  │  │    Twilio    │
│   Gateway    │  │     TTS      │  │   SMS/Voice  │
└──────────────┘  └──────────────┘  └──────────────┘
        │                  │                  │
        ▼                  ▼                  ▼
┌──────────────────────────────────────────────────────┐
│              Unified Task Management                  │
│         (todos.json + todo-manager.js)                │
└──────────────────────────────────────────────────────┘
```

## Key Capabilities

### Multi-Modal Communication
- **Text**: Discord messages, SMS
- **Voice**: TTS generation, phone calls, voice transcription
- **Visual**: Image viewing and processing

### Context Management
- User preferences and memory
- Channel-specific behavior
- Conversation history
- Task context across channels

### Agentic Workflows
- Autonomous monitoring and response
- Scheduled tasks (reminders, summaries)
- Event-driven webhooks
- State management across async operations

## Technology Stack

- **Runtime**: Node.js
- **AI**: Claude (Anthropic)
- **Voice**: ElevenLabs API
- **Telephony**: Twilio API
- **Chat**: Discord API (WebSocket + REST)
- **Storage**: JSON file-based (proof-of-concept)

## Setup

### Prerequisites

- Node.js 18+
- Discord bot token
- ElevenLabs API key
- Twilio account (Account SID, Auth Token, phone number)

### Environment Variables

```bash
# Discord
DISCORD_TOKEN="your_discord_bot_token"

# ElevenLabs
ELEVENLABS_API_KEY="your_elevenlabs_api_key"

# Twilio
TWILIO_ACCOUNT_SID="your_account_sid"
TWILIO_AUTH_TOKEN="your_auth_token"
```

### Installation

```bash
# Install dependencies
npm install

# Configure channels and numbers
cp config.example.json config.json
# Edit config.json with your settings

# Test integrations
npm test

# Start the assistant
npm start
```

## Use Cases

### 1. Task Capture Across Channels

**Discord**: `@squawk remind me to call the client`
**SMS**: Text `call the client` to your Twilio number
**Voice**: Call and say "remind me to call the client"

All methods add the same task to a unified list.

### 2. Voice Announcements

Generate natural voice messages and post to Discord:

```
@squawk say "The deployment is complete" in the announcements channel
```

### 3. SMS Reminders

Schedule daily task reminders via SMS:

```javascript
schedule_task({
  prompt: "Send todo reminders via SMS",
  schedule_type: "cron",
  schedule_value: "0 9 * * *" // 9am daily
})
```

### 4. Phone-Based Task Management

Call your Twilio number:
- Press 1: Hear pending tasks
- Press 2: Record a new task
- Press 3: Get status update

## Project Structure

```
squawk-box/
├── discord/
│   ├── client.js           # Discord WebSocket client
│   ├── commands.js         # Message handlers
│   └── config.json         # Channel configuration
├── voice/
│   ├── elevenlabs.js       # TTS generation
│   ├── voices.json         # Voice profiles
│   └── audio-cache/        # Generated audio files
├── twilio/
│   ├── client.js           # Twilio API wrapper
│   ├── webhook-server.js   # Inbound SMS/voice handlers
│   ├── send-reminder.js    # Outbound messaging
│   └── config.json         # Phone number authorization
├── todos/
│   ├── todo-manager.js     # Task CRUD operations
│   ├── todos.json          # Task storage
│   └── schema.md           # Data model
├── config.json             # Global configuration
├── package.json
└── README.md
```

## Configuration

### Discord Channels

```json
{
  "discord": {
    "channels": {
      "1234567890": {
        "name": "general",
        "trigger": "@squawk",
        "alwaysRespond": false
      }
    }
  }
}
```

### Authorized Phone Numbers

```json
{
  "twilio": {
    "authorizedNumbers": {
      "+15555555555": {
        "name": "User Name",
        "canAddTodos": true,
        "canReceiveReminders": true,
        "canReceiveCalls": true
      }
    }
  }
}
```

### Voice Profiles

```json
{
  "voices": {
    "default": {
      "voice_id": "21m00Tcm4TlvDq8ikWAM",
      "name": "Rachel",
      "model": "eleven_turbo_v2_5"
    }
  }
}
```

## Security Considerations

**For Production Use:**

- [ ] Replace JSON file storage with proper database
- [ ] Add authentication middleware for webhooks
- [ ] Implement rate limiting
- [ ] Use secrets management (not environment variables)
- [ ] Add audit logging
- [ ] Implement user permissions system
- [ ] Validate all inputs
- [ ] Use HTTPS for all webhook endpoints
- [ ] Add monitoring and alerting

**Current Implementation:**

This is a proof-of-concept. The current implementation uses:
- Simple JSON file storage
- Basic number-based authorization for Twilio
- Environment variables for secrets
- No rate limiting or advanced security

## Performance Characteristics

- **Response Time**: ~1-3s for Discord messages (Claude API latency)
- **Voice Generation**: ~2-5s for typical messages (ElevenLabs API)
- **SMS Delivery**: <1s (Twilio)
- **Webhook Processing**: <100ms

## Extensibility

The architecture supports easy addition of:
- New communication channels (Slack, Teams, etc.)
- Additional voice providers
- Alternative LLM backends
- Database storage layers
- Advanced scheduling systems
- Multi-user support
- Team/group collaboration features

## Demo Scenarios

### Scenario 1: Cross-Channel Task Management

1. User texts Twilio number: "Buy groceries"
2. Task added to central list
3. Discord notification posted
4. Daily reminder sent via SMS

### Scenario 2: Voice Announcements

1. Discord command: `@squawk announce "Meeting in 5 minutes"`
2. TTS generated with ElevenLabs
3. Audio posted to Discord voice channel
4. Optional SMS sent to team members

### Scenario 3: Phone-Based Interaction

1. User calls Twilio number
2. IVR menu presented
3. User selects option to hear tasks
4. Tasks read via TTS
5. User records new task via voice
6. Transcription added to task list

## Limitations (Proof-of-Concept)

- Single-user focused (no multi-tenancy)
- File-based storage (not scalable)
- No persistent WebSocket reconnection logic
- Basic error handling
- No load balancing or redundancy
- Synchronous webhook processing

## Future Enhancements

- [ ] Multi-user/team support
- [ ] Database backend (PostgreSQL)
- [ ] Advanced NLP for task extraction
- [ ] Calendar integration
- [ ] Email integration
- [ ] Web dashboard
- [ ] Mobile app
- [ ] Voice assistant mode (real-time conversation)
- [ ] Meeting transcription and summarization
- [ ] Smart scheduling and prioritization

## License

MIT License - See LICENSE file for details

## Contact

Built as a proof-of-concept for demonstrating agentic AI communication patterns.

---

**Note**: This is a proof-of-concept implementation. For production use, significant security, scalability, and reliability improvements are required.

#!/usr/bin/env node

/**
 * Twilio Webhook Server
 * Handles incoming SMS and voice calls
 */

const http = require('http');
const url = require('url');
const querystring = require('querystring');
const { handleIncomingSMS, generateTodoReminderTwiML, loadConfig } = require('./twilio-client');
const { execSync } = require('child_process');

const PORT = process.env.TWILIO_WEBHOOK_PORT || 3001;

function parseTodos() {
  try {
    const result = execSync('node /workspace/group/todos/todo-manager.js list --format=json', {
      encoding: 'utf8'
    });
    return JSON.parse(result);
  } catch (error) {
    console.error('Failed to load todos:', error);
    return [];
  }
}

const server = http.createServer((req, res) => {
  const parsedUrl = url.parse(req.url);

  // Handle POST requests (Twilio webhooks)
  if (req.method === 'POST') {
    let body = '';

    req.on('data', chunk => {
      body += chunk.toString();
    });

    req.on('end', () => {
      const params = querystring.parse(body);

      // Handle incoming SMS
      if (parsedUrl.pathname === '/sms') {
        const from = params.From;
        const messageBody = params.Body;

        console.log(`Incoming SMS from ${from}: ${messageBody}`);

        const result = handleIncomingSMS(from, messageBody);

        // Respond with TwiML
        const twiml = `<?xml version="1.0" encoding="UTF-8"?>
<Response>
  <Message>${result.success ? result.message : 'Error: ' + result.message}</Message>
</Response>`;

        res.writeHead(200, { 'Content-Type': 'text/xml' });
        res.end(twiml);

        // Log to file
        if (result.success) {
          const logEntry = `[${new Date().toISOString()}] SMS from ${result.sender}: Added todo "${messageBody}"\n`;
          require('fs').appendFileSync('/workspace/group/twilio/sms-log.txt', logEntry);
        }

        return;
      }

      // Handle incoming voice call
      if (parsedUrl.pathname === '/voice') {
        const from = params.From;
        console.log(`Incoming call from ${from}`);

        const config = loadConfig();
        const caller = config.authorizedNumbers[from];

        if (!caller) {
          // Unauthorized caller
          const twiml = `<?xml version="1.0" encoding="UTF-8"?>
<Response>
  <Say voice="Polly.Joanna">Sorry, this number is not authorized.</Say>
  <Hangup/>
</Response>`;
          res.writeHead(200, { 'Content-Type': 'text/xml' });
          res.end(twiml);
          return;
        }

        // Authorized - provide todo menu
        const twiml = `<?xml version="1.0" encoding="UTF-8"?>
<Response>
  <Gather action="/voice-menu" numDigits="1" timeout="5">
    <Say voice="Polly.Joanna">Hi ${caller.name.split(' ')[0]}. Press 1 to hear your todos. Press 2 to record a new todo. Press 3 to speak to Nybble.</Say>
  </Gather>
  <Say voice="Polly.Joanna">Sorry, I didn't get that. Goodbye.</Say>
  <Hangup/>
</Response>`;

        res.writeHead(200, { 'Content-Type': 'text/xml' });
        res.end(twiml);
        return;
      }

      // Handle voice menu selection
      if (parsedUrl.pathname === '/voice-menu') {
        const digit = params.Digits;

        if (digit === '1') {
          // Read todos
          const todos = parseTodos();
          const twiml = generateTodoReminderTwiML(todos);
          res.writeHead(200, { 'Content-Type': 'text/xml' });
          res.end(twiml);
          return;
        }

        if (digit === '2') {
          // Record a todo
          const twiml = `<?xml version="1.0" encoding="UTF-8"?>
<Response>
  <Say voice="Polly.Joanna">Please describe your todo after the beep. Press pound when finished.</Say>
  <Record action="/voice-todo" finishOnKey="#" maxLength="30" transcribe="true" transcribeCallback="/transcription"/>
  <Say voice="Polly.Joanna">I didn't receive a recording. Goodbye.</Say>
  <Hangup/>
</Response>`;
          res.writeHead(200, { 'Content-Type': 'text/xml' });
          res.end(twiml);
          return;
        }

        if (digit === '3') {
          // Future: connect to Claude voice session
          const twiml = `<?xml version="1.0" encoding="UTF-8"?>
<Response>
  <Say voice="Polly.Joanna">Voice assistant feature coming soon. Goodbye.</Say>
  <Hangup/>
</Response>`;
          res.writeHead(200, { 'Content-Type': 'text/xml' });
          res.end(twiml);
          return;
        }

        // Invalid option
        const twiml = `<?xml version="1.0" encoding="UTF-8"?>
<Response>
  <Say voice="Polly.Joanna">Invalid option. Goodbye.</Say>
  <Hangup/>
</Response>`;
        res.writeHead(200, { 'Content-Type': 'text/xml' });
        res.end(twiml);
        return;
      }

      // Handle transcription callback
      if (parsedUrl.pathname === '/transcription') {
        const transcription = params.TranscriptionText;
        const from = params.From;

        console.log(`Transcription from ${from}: ${transcription}`);

        const result = handleIncomingSMS(from, transcription);

        // Log to file
        if (result.success) {
          const logEntry = `[${new Date().toISOString()}] Voice from ${result.sender}: Added todo "${transcription}"\n`;
          require('fs').appendFileSync('/workspace/group/twilio/voice-log.txt', logEntry);
        }

        res.writeHead(200);
        res.end();
        return;
      }

      // Handle voice recording complete
      if (parsedUrl.pathname === '/voice-todo') {
        const twiml = `<?xml version="1.0" encoding="UTF-8"?>
<Response>
  <Say voice="Polly.Joanna">Got it. Your todo will be added once transcription is complete. Goodbye.</Say>
  <Hangup/>
</Response>`;
        res.writeHead(200, { 'Content-Type': 'text/xml' });
        res.end(twiml);
        return;
      }

      // Unknown endpoint
      res.writeHead(404);
      res.end('Not found');
    });

    return;
  }

  // Handle GET requests (health check)
  if (req.method === 'GET' && parsedUrl.pathname === '/health') {
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({
      status: 'ok',
      service: 'twilio-webhook',
      endpoints: ['/sms', '/voice', '/voice-menu', '/voice-todo', '/transcription']
    }));
    return;
  }

  // Default response
  res.writeHead(200);
  res.end('Nybble Twilio Webhook Server');
});

server.listen(PORT, () => {
  console.log(`Twilio webhook server listening on port ${PORT}`);
  console.log(`Endpoints:`);
  console.log(`  POST /sms - Handle incoming SMS`);
  console.log(`  POST /voice - Handle incoming calls`);
  console.log(`  POST /voice-menu - Handle voice menu selections`);
  console.log(`  POST /voice-todo - Handle voice recording complete`);
  console.log(`  POST /transcription - Handle transcription callback`);
  console.log(`  GET /health - Health check`);
});

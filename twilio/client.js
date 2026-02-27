#!/usr/bin/env node

/**
 * Twilio Integration for Nybble
 * Handles SMS and voice calls with todo list context
 */

const fs = require('fs');
const path = require('path');

const CONFIG_PATH = path.join(__dirname, 'config.json');
const TODO_MANAGER = '/workspace/group/todos/todo-manager.js';

// Load config
function loadConfig() {
  return JSON.parse(fs.readFileSync(CONFIG_PATH, 'utf8'));
}

// Check if Twilio credentials are available
function checkCredentials() {
  const accountSid = process.env.TWILIO_ACCOUNT_SID;
  const authToken = process.env.TWILIO_AUTH_TOKEN;

  if (!accountSid || !authToken) {
    console.error('Missing Twilio credentials. Set TWILIO_ACCOUNT_SID and TWILIO_AUTH_TOKEN environment variables.');
    return null;
  }

  return { accountSid, authToken };
}

// Send SMS
async function sendSMS(to, message) {
  const creds = checkCredentials();
  if (!creds) return false;

  const config = loadConfig();
  const from = config.twilioPhoneNumber;

  // Check if recipient is authorized
  const recipient = config.authorizedNumbers[to];
  if (!recipient || !recipient.canReceiveReminders) {
    console.error(`Unauthorized or SMS-disabled number: ${to}`);
    return false;
  }

  try {
    const response = await fetch(`https://api.twilio.com/2010-04-01/Accounts/${creds.accountSid}/Messages.json`, {
      method: 'POST',
      headers: {
        'Authorization': 'Basic ' + Buffer.from(`${creds.accountSid}:${creds.authToken}`).toString('base64'),
        'Content-Type': 'application/x-www-form-urlencoded'
      },
      body: new URLSearchParams({
        From: from,
        To: to,
        Body: message
      })
    });

    if (!response.ok) {
      const error = await response.text();
      console.error('Twilio API error:', error);
      return false;
    }

    const data = await response.json();
    console.log('SMS sent:', data.sid);
    return true;
  } catch (error) {
    console.error('Failed to send SMS:', error);
    return false;
  }
}

// Make a phone call with TwiML
async function makeCall(to, twimlUrl) {
  const creds = checkCredentials();
  if (!creds) return false;

  const config = loadConfig();
  const from = config.twilioPhoneNumber;

  // Check if recipient is authorized
  const recipient = config.authorizedNumbers[to];
  if (!recipient || !recipient.canReceiveCalls) {
    console.error(`Unauthorized or call-disabled number: ${to}`);
    return false;
  }

  try {
    const response = await fetch(`https://api.twilio.com/2010-04-01/Accounts/${creds.accountSid}/Calls.json`, {
      method: 'POST',
      headers: {
        'Authorization': 'Basic ' + Buffer.from(`${creds.accountSid}:${creds.authToken}`).toString('base64'),
        'Content-Type': 'application/x-www-form-urlencoded'
      },
      body: new URLSearchParams({
        From: from,
        To: to,
        Url: twimlUrl
      })
    });

    if (!response.ok) {
      const error = await response.text();
      console.error('Twilio API error:', error);
      return false;
    }

    const data = await response.json();
    console.log('Call initiated:', data.sid);
    return true;
  } catch (error) {
    console.error('Failed to make call:', error);
    return false;
  }
}

// Generate TwiML for todo reminder
function generateTodoReminderTwiML(todos) {
  const count = todos.length;
  let message = `Hi, this is Nybble. You have ${count} pending todo${count === 1 ? '' : 's'}. `;

  if (count <= 3) {
    todos.forEach((todo, i) => {
      message += `${i + 1}. ${todo.title}. `;
    });
  } else {
    message += `The top three are: `;
    todos.slice(0, 3).forEach((todo, i) => {
      message += `${i + 1}. ${todo.title}. `;
    });
  }

  message += `Check Discord for the full list.`;

  return `<?xml version="1.0" encoding="UTF-8"?>
<Response>
  <Say voice="Polly.Joanna">${message}</Say>
</Response>`;
}

// Handle incoming SMS (webhook handler)
function handleIncomingSMS(from, body) {
  const config = loadConfig();
  const sender = config.authorizedNumbers[from];

  if (!sender || !sender.canAddTodos) {
    return {
      success: false,
      message: 'Unauthorized number'
    };
  }

  // Parse the message
  // Format: "todo: <title>" or just "<title>" (assumes it's a todo)
  const todoMatch = body.match(/^(?:todo:\s*)?(.+)$/i);
  if (!todoMatch) {
    return {
      success: false,
      message: 'Could not parse todo'
    };
  }

  const title = todoMatch[1].trim();

  // Add to todo list via todo-manager
  const { execSync } = require('child_process');
  try {
    const result = execSync(`node ${TODO_MANAGER} add "${title.replace(/"/g, '\\"')}"`, {
      encoding: 'utf8'
    });

    return {
      success: true,
      message: `Added: ${title}`,
      sender: sender.name
    };
  } catch (error) {
    return {
      success: false,
      message: 'Failed to add todo',
      error: error.message
    };
  }
}

// CLI interface
if (require.main === module) {
  const args = process.argv.slice(2);
  const command = args[0];

  switch (command) {
    case 'send-sms':
      const [to, ...msgParts] = args.slice(1);
      const message = msgParts.join(' ');
      sendSMS(to, message).then(success => {
        process.exit(success ? 0 : 1);
      });
      break;

    case 'call':
      const [callTo, twimlUrl] = args.slice(1);
      makeCall(callTo, twimlUrl).then(success => {
        process.exit(success ? 0 : 1);
      });
      break;

    case 'test':
      console.log('Twilio configuration test:');
      const creds = checkCredentials();
      if (creds) {
        console.log('✓ Credentials found');
        const config = loadConfig();
        console.log('✓ Config loaded');
        console.log(`  Phone: ${config.twilioPhoneNumber}`);
        console.log(`  Authorized numbers: ${Object.keys(config.authorizedNumbers).length}`);
      } else {
        console.log('✗ Missing credentials');
        process.exit(1);
      }
      break;

    default:
      console.log('Usage:');
      console.log('  node twilio-client.js send-sms <to> <message>');
      console.log('  node twilio-client.js call <to> <twiml-url>');
      console.log('  node twilio-client.js test');
      process.exit(1);
  }
}

module.exports = {
  sendSMS,
  makeCall,
  handleIncomingSMS,
  generateTodoReminderTwiML,
  loadConfig
};

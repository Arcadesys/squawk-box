#!/usr/bin/env node

/**
 * Send todo reminders via SMS or voice call
 */

const { sendSMS, makeCall, loadConfig } = require('./twilio-client');
const { execSync } = require('child_process');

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

function formatTodosSMS(todos) {
  if (todos.length === 0) {
    return 'No pending todos! 🎉';
  }

  let message = `You have ${todos.length} pending todo${todos.length === 1 ? '' : 's'}:\n\n`;

  todos.slice(0, 5).forEach((todo, i) => {
    message += `${i + 1}. ${todo.title}\n`;
  });

  if (todos.length > 5) {
    message += `\n...and ${todos.length - 5} more. Check Discord for the full list.`;
  }

  return message;
}

async function sendReminders(method = 'sms') {
  const config = loadConfig();
  const todos = parseTodos();

  // Get all authorized numbers that can receive reminders
  const recipients = Object.entries(config.authorizedNumbers)
    .filter(([number, info]) => info.canReceiveReminders)
    .map(([number, info]) => ({ number, info }));

  if (recipients.length === 0) {
    console.log('No authorized recipients configured');
    return;
  }

  for (const { number, info } of recipients) {
    console.log(`Sending reminder to ${info.name} (${number})...`);

    if (method === 'sms') {
      const message = formatTodosSMS(todos);
      await sendSMS(number, message);
    } else if (method === 'call') {
      // For calls, we need a publicly accessible TwiML URL
      // For now, just log that we'd make a call
      console.log('Call reminders require webhook server to be publicly accessible');
      console.log('Set up ngrok or similar to expose /voice-menu endpoint');
    }
  }
}

// CLI
if (require.main === module) {
  const method = process.argv[2] || 'sms';
  sendReminders(method).catch(error => {
    console.error('Failed to send reminders:', error);
    process.exit(1);
  });
}

module.exports = { sendReminders };

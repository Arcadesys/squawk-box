/**
 * Discord Client - Simplified for proof-of-concept
 * Handles message sending and basic API operations
 */

async function sendMessage(channelId, content) {
  const token = process.env.DISCORD_TOKEN;
  if (!token) {
    throw new Error('DISCORD_TOKEN environment variable not set');
  }

  const response = await fetch(`https://discord.com/api/v10/channels/${channelId}/messages`, {
    method: 'POST',
    headers: {
      'Authorization': `Bot ${token}`,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({ content })
  });

  if (!response.ok) {
    const error = await response.text();
    throw new Error(`Discord API error: ${error}`);
  }

  return await response.json();
}

async function sendFile(channelId, filePath, filename, message = '') {
  const token = process.env.DISCORD_TOKEN;
  if (!token) {
    throw new Error('DISCORD_TOKEN environment variable not set');
  }

  const fs = require('fs');
  const FormData = require('form-data');

  const form = new FormData();
  form.append('file', fs.createReadStream(filePath), filename);

  if (message) {
    form.append('payload_json', JSON.stringify({ content: message }));
  }

  const response = await fetch(`https://discord.com/api/v10/channels/${channelId}/messages`, {
    method: 'POST',
    headers: {
      'Authorization': `Bot ${token}`,
      ...form.getHeaders()
    },
    body: form
  });

  if (!response.ok) {
    const error = await response.text();
    throw new Error(`Discord API error: ${error}`);
  }

  return await response.json();
}

async function getChannel(channelId) {
  const token = process.env.DISCORD_TOKEN;
  if (!token) {
    throw new Error('DISCORD_TOKEN environment variable not set');
  }

  const response = await fetch(`https://discord.com/api/v10/channels/${channelId}`, {
    headers: {
      'Authorization': `Bot ${token}`
    }
  });

  if (!response.ok) {
    const error = await response.text();
    throw new Error(`Discord API error: ${error}`);
  }

  return await response.json();
}

module.exports = {
  sendMessage,
  sendFile,
  getChannel
};

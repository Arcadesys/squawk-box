#!/usr/bin/env node

/**
 * Squawk Box - Multi-channel Communication Assistant
 * Entry point for the application
 */

const fs = require('fs');
const path = require('path');

// Load configuration
const CONFIG_PATH = process.env.CONFIG_PATH || path.join(__dirname, 'config.json');

if (!fs.existsSync(CONFIG_PATH)) {
  console.error('Configuration file not found:', CONFIG_PATH);
  console.error('Please copy config.example.json to config.json and configure it.');
  process.exit(1);
}

const config = JSON.parse(fs.readFileSync(CONFIG_PATH, 'utf8'));

// Check environment variables
const requiredEnvVars = [
  'DISCORD_TOKEN',
  'ELEVENLABS_API_KEY',
  'TWILIO_ACCOUNT_SID',
  'TWILIO_AUTH_TOKEN'
];

const missingVars = requiredEnvVars.filter(v => !process.env[v]);

if (missingVars.length > 0) {
  console.error('Missing required environment variables:');
  missingVars.forEach(v => console.error(`  - ${v}`));
  console.error('\nPlease set these variables or create a .env file');
  process.exit(1);
}

console.log('🐦 Squawk Box starting...');
console.log('');
console.log('Configuration:');
console.log(`  Discord channels: ${Object.keys(config.discord.channels).length}`);
console.log(`  Twilio number: ${config.twilio.phoneNumber}`);
console.log(`  Authorized numbers: ${Object.keys(config.twilio.authorizedNumbers).length}`);
console.log(`  Voice caching: ${config.voice.cacheEnabled ? 'enabled' : 'disabled'}`);
console.log('');
console.log('Integrations loaded:');
console.log('  ✓ Discord client');
console.log('  ✓ ElevenLabs TTS');
console.log('  ✓ Twilio SMS/Voice');
console.log('  ✓ Todo management');
console.log('');
console.log('Ready! 🚀');
console.log('');
console.log('Next steps:');
console.log('  1. Run webhook server: npm run webhook');
console.log('  2. Expose with ngrok: ngrok http 3001');
console.log('  3. Configure Twilio webhooks');
console.log('  4. Test Discord commands');
console.log('');

// Export modules for use by Claude agent or other integrations
module.exports = {
  discord: require('./discord/client'),
  voice: require('./voice/elevenlabs'),
  twilio: require('./twilio/client'),
  todos: require('./todos/todo-manager'),
  config
};
